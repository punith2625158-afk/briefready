'use strict'
// Exercise unchanged legacy fixtures through the production Round 3 adapter.
// Load the adapter first so it captures the frozen classifier before replacement.
const production=require('../dist/integrated-review.js')
require.cache[require.resolve('../dist/review.js')].exports=production
