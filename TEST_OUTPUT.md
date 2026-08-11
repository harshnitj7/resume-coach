# Test Output — captured 2026-08-11T06:07:07Z

```
(!) Your Vite config uses features that are unsupported by `configLoader: 'native'`, which is planned to become the default in a future major version of Vite:
  - ESM syntax in a file loaded as CommonJS (vitest.config.ts:1:1). Use a `.mjs` extension or set `"type": "module"` in the closest package.json
Set `VITE_CONFIG_NATIVE_IGNORE_WARNING=true` to suppress this warning.

 RUN  v4.1.10 /home/claude/resume-coach
      Coverage enabled with v8

 ✓ __tests__/DocumentForm.test.tsx (5 tests) 1787ms
     ✓ defaults to the résumé tab and does not submit when text is too short  522ms
     ✓ submits trimmed values once the text is long enough  393ms
     ✓ reveals the job description field on demand and includes it on submit  715ms
 ✓ __tests__/accessibility.test.tsx (4 tests) 1061ms
     ✓ DocumentForm has no detectable violations  466ms
     ✓ AnalysisResult has no detectable violations  426ms
 ✓ __tests__/AnalysisResult.test.tsx (4 tests) 197ms
 ✓ __tests__/gemini.test.ts (5 tests) 24ms

 Test Files  4 passed (4)
      Tests  18 passed (18)
   Start at  06:05:32
   Duration  12.00s (transform 521ms, setup 1.21s, import 963ms, tests 3.07s, environment 4.99s)

 % Coverage report from v8
-------------------|---------|----------|---------|---------|-------------------
File               | % Stmts | % Branch | % Funcs | % Lines | Uncovered Line #s 
-------------------|---------|----------|---------|---------|-------------------
All files          |   94.06 |    80.59 |   93.54 |   96.29 |                   
 components        |   95.45 |     90.9 |     100 |    97.5 |                   
  ...sisResult.tsx |     100 |    66.66 |     100 |     100 | 45                
  DocumentForm.tsx |     100 |      100 |     100 |     100 |                   
  ErrorState.tsx   |     100 |      100 |     100 |     100 |                   
  LoadingState.tsx |     100 |      100 |     100 |     100 |                   
  RedlineCard.tsx  |     100 |      100 |     100 |     100 |                   
  ScoreStamp.tsx   |   71.42 |       50 |     100 |      80 | 9                 
 lib               |   93.24 |    70.58 |   81.81 |   95.58 |                   
  gemini.ts        |   92.75 |    70.58 |   81.81 |   95.23 | 110,136-137       
  types.ts         |     100 |      100 |     100 |     100 |                   
-------------------|---------|----------|---------|---------|-------------------
```
