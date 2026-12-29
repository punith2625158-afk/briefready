// Run from the repository root in a disposable checkout:
// npm install --no-save --ignore-scripts @stryker-mutator/core@9.4.0
// npx --no-install stryker run qa/stryker-acceptance.config.mjs
// This does not install any runtime dependency or modify deployed files.
export default {
  mutate:['dist/acceptance-planner.js'],
  testRunner:'command',
  commandRunner:{command:'node --test acceptance-planner-regressions.cjs acceptance-planner-integration-regressions.cjs'},
  coverageAnalysis:'off',
  concurrency:4,
  reporters:['clear-text','progress','json'],
  jsonReporter:{fileName:'reports/mutation/acceptance.json'},
  tempDirName:'.stryker-tmp',
  ignorePatterns:['reports','node_modules']
}
