// The newest changelog entry is the release number. Every release adds one,
// while any single script may stay the same. An open game asks for it to learn
// that a newer build is out. No database, so asking costs nothing.
export function release(shell){
 const [,build,title='']=shell.match(/<article data-release="(\d+)">(?:\s*<h3>([^<]*)<\/h3>)?/)||[]
 return {build:Number(build)||0,title}
}
