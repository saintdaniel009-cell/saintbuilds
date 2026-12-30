/* Every video on the site. To add one: put the film in /videos, a 7s muted loop at
   /videos/reel/<id>.mp4 and a 16-frame strip at /videos/reel/<id>.webp, then add a line here.
   still = which of the 16 strip frames to show at rest. glow = the light behind the reel. lead = the film the reel opens on. */
window.VIDEOS=[
 {id:'mens-day',  title:"Happy Men's Day",    kind:'Clay-style film for Rigo',        group:'AI films', src:'videos/mens-day.mp4',        w:1920,h:1080,dur:62.7, still:4, glow:'#a8652a'},
 {id:'mended',    title:'Mended',             kind:'Hand-drawn short film',           group:'AI films', src:'videos/mended.mp4',          w:1920,h:1080,dur:98.4, still:2, glow:'#1d6a78'},
 {id:'samson',    title:'Samson',             kind:'Anime fight film',                group:'AI films', src:'videos/samson.mp4',          w:1920,h:1080,dur:51.4, still:3, glow:'#9a6a2c', lead:true},
 {id:'temple',    title:'The Temple',         kind:'Anime Bible film',                group:'AI films', src:'videos/the-temple.mp4',      w:1920,h:1080,dur:35.0, still:7, glow:'#3b6ea8'},
 {id:'relic',     title:'The Relic Crossing', kind:'Short film',                      group:'AI films', src:'videos/relic-crossing.mp4',  w:1920,h:1080,dur:98.0, still:4, glow:'#5f6b34'},
 {id:'doomsday',  title:'Doomsday in Lagos',  kind:'Fan film',                        group:'AI films', src:'videos/doomsday.mp4',        w:1920,h:1080,dur:32.4, still:10, glow:'#56606e'},
 {id:'mech',      title:'Mech suit',          kind:'Suit-up sequence',                group:'AI films', src:'videos/mech-suit.mp4',       w:1080,h:1920,dur:9.9,  still:7, glow:'#8a4a5c'},
 {id:'pharmacy',  title:'Pharmacy owner',     kind:'Cinematic spot for Rigo',         group:'AI films', src:'reel/ai/ai-film.mp4',        w:1920,h:1080,dur:22.5, still:8, glow:'#3f6672'},
 {id:'chat',      title:'The chat',           kind:'Financing ad for Rigo',           group:'AI films', src:'reel/ai/rigo-chat.mp4',      w:1080,h:1920,dur:27.2, still:0, glow:'#7a6a55'},
 {id:'story',     title:'Illustrated story',  kind:'Animated walkthrough for Rigo',   group:'AI films', src:'reel/ai/illustrated-story.mp4',w:1080,h:1350,dur:39.1,still:7, glow:'#6d3f9c'},
 {id:'rav',       title:'Rigo animated story',kind:'2D character animation',          group:'Motion',   src:'videos/rav-pilot.mp4',       w:1080,h:1920,dur:76.2, still:2, glow:'#7b45b5'},
 {id:'edonkast',  title:'E Don Kast launch',  kind:'Product promo',                   group:'Motion',   src:'videos/chatbot.mp4',         w:720, h:1280,dur:22.3, still:5, glow:'#2c7f7d'},
 {id:'app',       title:'Rigo app',           kind:'Sign-in to transfer',             group:'Motion',   src:'work/rigo/demo/rigo-transfer.mp4?v=2',w:720,h:1558,dur:37.5,still:5,glow:'#4b2a78'},
 {id:'aizenosa',  title:'Aizenosa Abu',       kind:'Personal brand ad',               group:'Brand and social', src:'videos/aizenosa.mp4',w:1080,h:1920,dur:88.8, still:7, glow:'#6b5a4a'},
 {id:'rigo',      title:'Rigo explainer',     kind:'Brand story with AI footage',     group:'Brand and social', src:'videos/rigo.mp4',    w:1080,h:1920,dur:78.2, still:3, glow:'#3c5a78'},
 {id:'vendpay',   title:'VendPay',            kind:'Talking-head promo',              group:'Brand and social', src:'videos/vendpay.mp4', w:1080,h:1920,dur:37.8, still:0, glow:'#a1502a'},
 {id:'showreel',  title:'Showreel',           kind:'Edits, motion and renders',       group:'Brand and social', src:'videos/showreel.mp4',w:1080,h:1920,dur:68.0, still:4, glow:'#7a1f2b'}
];
