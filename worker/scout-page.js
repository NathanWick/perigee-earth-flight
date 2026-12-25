// The page at /games/scout: look round the Earth and copy a place.
import {searches} from '../public/scout-core.js'
export const scoutPage=page=>page.replace('<!--kinds-->',()=>Object.entries(searches).map(([id,means])=>`<option value="${id}" title="${means.replaceAll('`','')}">${id[0].toUpperCase()+id.slice(1)}</option>`).join(''))
