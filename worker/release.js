// The shell's flight.js number is the release number. An open game asks for
// it to learn that a newer one is out. No database, so asking costs nothing.
export function release(shell){
 const build=Number(shell.match(/flight\.js\?v=(\d+)/)?.[1])||0
 const title=shell.match(/<article data-release="\d+">\s*<h3>([^<]*)<\/h3>/)?.[1]||''
 return {build,title}
}
