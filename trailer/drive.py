await run('jump',"""M.racewayEnabled(1);place(-170,-135,0,0,.2);buggy.toggle();window.drive=n=>{for(let i=0;i<n;i++)buggy.drive(s,1/120,{forward:1})};drive(154)""","drive(7);s.tilt=.186+.107*Math.sin(Math.PI*t)",115)
await run('mill',"""window.mill=millExperiment(M,(...v)=>v);mill.setup();place(415,128,3,-.31,.48)""","""if(i===7)mill.run();for(let j=0;j<3;j++){M.flowStep(.04);mill.tick(.04)}arc(412.4,137.55,6.7,8.6-2.9*t,3.4-1.92*t,-.44+.89*t)""",100)
await run('racein',"place(-170,-135,0,0,.2);buggy.toggle('roadster');drive(23)","drive(5);s.tilt=.205",60)
