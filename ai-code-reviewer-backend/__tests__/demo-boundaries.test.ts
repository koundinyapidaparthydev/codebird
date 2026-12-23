import fs from 'fs';
import path from 'path';
import { execFileSync } from 'child_process';
import { gitDiffTool, resolveSafePath } from '../src/tools';
import { findingMatchesLabel } from '../src/eval/score';
import { makeWorkspace } from './helpers';

test('nested workspace does not inherit parent changes or follow symlinks', async () => {
  const root = makeWorkspace({'notes.txt':'original'});
  try {
    const git = (...args:string[]) => execFileSync('git', args, {cwd:root});
    git('init','-q');
    git('add','notes.txt');
    fs.writeFileSync(path.join(root,'notes.txt'),'changed');
    const child = path.join(root,'work');
    fs.mkdirSync(child);
    fs.symlinkSync(root,path.join(child,'link'));
    expect(() => resolveSafePath(child,'link/notes.txt')).toThrow(/link/);
    const diff = await gitDiffTool.execute({}, {workspaceRoot:child});
    expect(diff).toMatchObject({ok:true,data:{empty:true,diff:''}});
    expect(await gitDiffTool.execute({}, {workspaceRoot:root})).toMatchObject({ok:true,data:{empty:false}});
  } finally { fs.rmSync(root,{recursive:true,force:true}); }
});

test('a matching keyword cannot override the wrong rule or file', () => {
  const label = {file:'src/list.js',rule:'off_by_one'};
  const finding = {...label, message:'length', severity:'high' as const, line:3, evidence:'', suggestion:''};
  expect(findingMatchesLabel({...finding,file:'other/list.js'},label)).toBe(false);
  expect(findingMatchesLabel({...finding,rule:'other'},label)).toBe(false);
  expect(findingMatchesLabel(finding,label)).toBe(true);
});
