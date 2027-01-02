import { startScene } from '../../../shared/foothills/viewer.js'
import * as config from './settings.js'
import { buildDistrict, makeLakeSurface } from './district.js'
startScene(config, { buildDistrict, makeLakeSurface })
