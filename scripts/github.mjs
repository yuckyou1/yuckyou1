import {setTimeout as pause} from 'node:timers/promises';
import {strict as assert} from 'node:assert';
import {normalizeActivity,projects} from './activity.mjs';

const api='https://api.github.com';
const owner='yuckyou1';
const maxDelayMs=75_000;
const timeoutMs=12_000;

function retryDelay(response,attempt,now){
  const retry=response.headers.get('retry-after');
  if(retry!==null){
    const seconds=Number(retry);
    const ms=Number.isFinite(seconds)?seconds*1000:Date.parse(retry)-now;
    if(Number.isFinite(ms))return Math.max(0,ms)+1_000;
  }
  const reset=response.headers.get('x-ratelimit-reset');
  if(response.headers.get('x-ratelimit-remaining')==='0'&&reset!==null&&Number.isFinite(Number(reset))){
    return Math.max(0,Number(reset)*1000-now)+1_000;
  }
  if(response.status===403||response.status===429)return 60_000*2**attempt;
  return 2_000*2**attempt;
}

export function createGitHubClient({
  token='', fetcher=fetch, wait=pause, now=Date.now,
}={}){
  return async function get(pathname){
    const url=new URL(pathname,api);
    assert.equal(url.origin,api);
    const headers={'Accept':'application/vnd.github+json','User-Agent':'blueprint-profile','X-GitHub-Api-Version':'2022-11-28'};
    let useToken=Boolean(token), attempt=0;
    while(attempt<3){
      if(useToken)headers.Authorization='Bearer '+token;
      else delete headers.Authorization;
      let response;
      try{
        response=await fetcher(url,{headers,redirect:'error',signal:AbortSignal.timeout(timeoutMs)});
      }catch(error){
        if(attempt===2)throw new Error('GitHub network request failed for '+url.pathname,{cause:error});
        await wait(2_000*2**attempt++);
        continue;
      }
      if(response.ok)return {body:await response.json(),links:response.headers.get('link')??''};
      const body=await response.json().catch(()=>({}));
      const limited=response.status===429||response.status===403&&(
        response.headers.get('x-ratelimit-remaining')==='0'||response.headers.has('retry-after')||/rate limit/i.test(body.message??'')
      );
      if(useToken&&!limited&&(response.status===404||response.status===403&&/resource not accessible/i.test(body.message??''))){
        useToken=false;
        continue;
      }
      if(limited||response.status>=500){
        const delay=retryDelay(response,attempt,now());
        if(attempt<2&&delay<=maxDelayMs){
          await wait(delay);
          attempt++;
          continue;
        }
      }
      throw new Error('GitHub '+response.status+' for '+url.pathname+(limited?' (rate limit)':''));
    }
    throw new Error('GitHub retries exhausted for '+url.pathname);
  };
}

export function commitCount(body,links){
  assert.ok(Array.isArray(body)&&body.length===1,'Commit response was empty or unexpected');
  const target=links.match(/<([^>]+)>;\s*rel="last"/);
  if(!target){
    assert.doesNotMatch(links,/rel="next"/,'Ambiguous commit pagination');
    return 1;
  }
  const url=new URL(target[1]);
  assert.equal(url.origin,api);
  assert.match(url.pathname,/^\/(repos\/yuckyou1\/[\w.-]+|repositories\/\d+)\/commits$/);
  assert.equal(url.searchParams.get('per_page'),'1');
  const page=url.searchParams.get('page');
  assert.match(page,/^[1-9]\d*$/);
  const count=Number(page);
  assert.ok(Number.isSafeInteger(count));
  return count;
}

export async function fetchPublicActivity(get=createGitHubClient({token:process.env.GH_TOKEN??''})){
  const result=[];
  for(const {slug} of projects){
    const path='/repos/'+owner+'/'+slug;
    const repo=(await get(path)).body;
    assert.equal(repo.full_name?.toLowerCase(),(owner+'/'+slug).toLowerCase());
    assert.ok(repo.private===false&&repo.visibility==='public','Expected a public repository');
    assert.match(repo.default_branch,/^[\w./-]{1,120}$/);
    const commits=await get(path+'/commits?sha='+encodeURIComponent(repo.default_branch)+'&per_page=1');
    const count=commitCount(commits.body,commits.links);
    const date=commits.body[0]?.commit?.committer?.date;
    assert.match(date,/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}Z$/);
    const languages=(await get(path+'/languages')).body;
    result.push({slug,branch:repo.default_branch,commits:count,latestCommit:date.slice(0,10),languages});
  }
  return normalizeActivity({projects:result});
}

