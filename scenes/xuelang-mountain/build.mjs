import { buildPage } from '../../shared/foothills/build.mjs'
import * as config from './src/settings.js'
import info from './scene.json' with { type: 'json' }
await buildPage(config, info)
