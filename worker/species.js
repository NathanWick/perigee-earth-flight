import '../public/effects.js'
import '../public/weighing.js'
import '../public/game-check.js'
// The names of every animal, read from the game's own list, so the server
// checks a game against the same ones. Position is the animal's number.
export function species(wild){
 const first=/^const species=(\[.*?\])$/m.exec(wild),rest=/^const wildlife=(\[\[.*\]\])$/m.exec(wild)
 return [...JSON.parse(first[1].replaceAll("'",'"')),...JSON.parse(rest[1]).map(r=>r[0])]
}
