import {check} from '../../../shared/foothills/check.mjs'
import * as config from '../src/settings.js'
import {buildDistrict} from '../src/district.js'
check(config,buildDistrict)
