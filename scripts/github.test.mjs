import test from 'node:test';
import assert from 'node:assert/strict';
import {existsSync,mkdtempSync,readFileSync,rmSync,writeFileSync} from 'node:fs';
import {join} from 'node:path';
import {tmpdir} from 'node:os';
import {createGitHubClient,commitCount,fetchPublicActivity} from './github.mjs';
import {activityFiles,normalizeActivity} from './activity.mjs';
import {applyActivity,stageActivity} from './refresh.mjs';
import {writeFiles} from './generate.mjs';

const response=(status,body,headers={})=>new Response(JSON.stringify(body),{status,headers});
const completeLink='<https://api.github.com/repositories/25/commits?sha=main&per_page=1&page=46>; rel="last"';
const commits=[{commit:{committer:{date:'2026-12-14T10:28:58Z'}}}];
const fixture={projects:[
  {slug:'PortSweep',branch:'main',commits:46,latestCommit:'2026-12-14',languages:{Python:40}},
  {slug:'pigeon',branch:'main',commits:1,latestCommit:'2026-12-14',languages:{TypeScript:1,Rust:6}},
]};

test('reads one result per page and rejects ambiguous or foreign pagination',()=>{
  assert.equal(commitCount(commits,completeLink),46);
  assert.equal(commitCount(commits,''),1);
  assert.throws(()=>commitCount(commits,completeLink.replace('last','next')),/Ambiguous/);
  assert.throws(()=>commitCount(commits,completeLink.replace('api.github.com','elsewhere.invalid')));
  assert.throws(()=>commitCount([],completeLink),/unexpected/);
});

test('honors Retry-After before a bounded retry',async()=>{
  const waited=[], input=[response(429,{message:'rate limit'},{'Retry-After':'4'}),response(200,{success:true})];
  const get=createGitHubClient({fetcher:()=>input.shift(),wait:ms=>waited.push(ms)});
  assert.deepEqual((await get('/repos/yuckyou1/pigeon')).body,{success:true});
  assert.deepEqual(waited,[5000]);
});

test('stops on a long reset without hammering the endpoint',async()=>{
  let calls=0;
  const get=createGitHubClient({
    now:()=>0,
    fetcher:()=>{
      calls++;
      return response(403,{message:'rate limit'},{'x-ratelimit-remaining':'0','x-ratelimit-reset':'3600'});
    },
    wait:()=>assert.fail('Should defer to a later run.'),
  });
  await assert.rejects(get('/repos/yuckyou1/pigeon'),/rate limit/);
  assert.equal(calls,1);
});

test('falls back to public access for an installation-scope denial',async()=>{
  const headers=[], input=[response(403,{message:'Resource not accessible by integration'}),response(200,{success:true})];
  const get=createGitHubClient({
    token:'test-token',
    fetcher:(_,init)=>{headers.push(init.headers.Authorization);return input.shift();},
  });
  assert.deepEqual((await get('/repos/yuckyou1/pigeon')).body,{success:true});
  assert.deepEqual(headers,['Bearer test-token',undefined]);
  await assert.rejects(get('https://elsewhere.invalid/api'));
});

test('collects from the allowlisted public repositories and sorts language bytes',async()=>{
  const calls=[];
  const get=async(path)=>{
    calls.push(path);
    const item=fixture.projects[path.includes('PortSweep')?0:1];
    if(path.endsWith('/languages'))return {body:item.languages};
    if(path.includes('/commits?'))return {body:commits,links:item.commits===1?'':completeLink};
    return {body:{full_name:'yuckyou1/'+item.slug,private:false,visibility:'public',default_branch:'main'}};
  };
  const activity=await fetchPublicActivity(get);
  assert.deepEqual(activity,normalizeActivity(fixture));
  assert.equal(calls.length,6);
  assert.deepEqual(Object.keys(activity.projects[1].languages),['Rust','TypeScript']);
});

test('private visibility and partial failures abort before any publishable result',async()=>{
  await assert.rejects(fetchPublicActivity(async()=>({body:{
    full_name:'yuckyou1/PortSweep',private:true,visibility:'private',default_branch:'main',
  }})),/public repository/);
  let requested=0;
  await assert.rejects(fetchPublicActivity(async()=>{
    requested++;
    if(requested===1)return {body:{full_name:'yuckyou1/PortSweep',private:false,visibility:'public',default_branch:'main'}};
    if(requested===2)return {body:commits,links:completeLink};
    throw new Error('Language request failed');
  }),/Language request failed/);
  assert.equal(requested,3);
});

test('noisy fields and reordered API data cannot change canonical output',()=>{
  const variant=structuredClone(fixture);
  variant.auditDate='2000-01-01';
  variant.projects.reverse();
  variant.projects[0].languages={Rust:6,TypeScript:1};
  variant.projects[0].stars=9000;
  assert.deepEqual(activityFiles(variant),activityFiles(fixture));
  variant.projects[0].latestCommit='2026-02-29';
  assert.throws(()=>activityFiles(variant),/Invalid commit date/);
});

test('failed runs and invalid staged files preserve the last successful snapshot',async()=>{
  const parent=tmpdir();
  const area=mkdtempSync(join(parent,'blueprint-test-'));
  const repo=join(area,'repo'), staging=join(area,'stage');
  const path=join(repo,'data/public-activity.json');
  try{
    writeFiles(repo,activityFiles(fixture));
    const baseline=readFileSync(path,'utf8');
    assert.equal(await stageActivity(staging,repo,async()=>fixture),false);
    assert.equal(existsSync(staging),false);
    await assert.rejects(stageActivity(staging,repo,async()=>{throw new Error('Disconnected');}),/Disconnected/);
    assert.equal(existsSync(staging),false);
    assert.equal(readFileSync(path,'utf8'),baseline);
    const changed=structuredClone(fixture);
    changed.projects[0].commits=47;
    assert.equal(await stageActivity(staging,repo,async()=>changed),true);
    const artifact=join(staging,'assets/activity/repositories-dark.svg');
    const correct=readFileSync(artifact,'utf8');
    writeFileSync(artifact,'invalid');
    assert.throws(()=>applyActivity(staging,repo),/does not match/);
    assert.equal(readFileSync(path,'utf8'),baseline);
    writeFileSync(artifact,correct);
    applyActivity(staging,repo);
    assert.equal(JSON.parse(readFileSync(path,'utf8')).projects[0].commits,47);
  }finally{
    assert.ok(area.startsWith(join(parent,'blueprint-test-')));
    rmSync(area,{recursive:true});
  }
});

