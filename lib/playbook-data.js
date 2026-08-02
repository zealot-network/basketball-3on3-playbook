// Shared by the engine and the API so the client and server can never disagree
// about what a valid playbook is.

export const uid = () => Math.random().toString(36).slice(2, 9);

export function seedData(){
  const P = (x,y)=>({x,y});
  return { v:1, sets:[
    { id:'spread', name:'Spread', plays:[
      { id:uid(), name:'Give & Go',
        formation:[P(430,200),P(85,200),P(255,208)], ballStart:0,
        steps:[
          {actions:[{type:'pass',to:2}]},
          {actions:[{type:'cut',player:0,path:[P(430,200),P(390,120),P(330,84),P(288,70)]}]},
          {actions:[{type:'pass',to:0}]},
        ]},
      { id:uid(), name:'Back Cut',
        formation:[P(430,200),P(85,200),P(255,208)], ballStart:0,
        steps:[
          {actions:[{type:'cut',player:2,path:[P(255,208),P(330,240)]}]},
          {actions:[
            {type:'cut',player:2,path:[P(330,240),P(295,125),P(270,88)]},
            {type:'pass',to:2}
          ]},
        ]},
      { id:uid(), name:'Screen Away',
        formation:[P(430,200),P(85,200),P(255,208)], ballStart:0,
        steps:[
          {actions:[{type:'pass',to:2}]},
          {actions:[{type:'screen',player:0,path:[P(430,200),P(300,190),P(160,185)]}]},
          {actions:[{type:'cut',player:1,path:[P(85,200),P(128,168),P(215,112),P(272,80)]}]},
          {actions:[{type:'pass',to:1}]},
        ]},
      { id:uid(), name:'Clear Out',
        formation:[P(430,200),P(85,200),P(255,208)], ballStart:0,
        steps:[
          {actions:[
            {type:'cut',player:2,path:[P(255,208),P(180,140),P(112,92)]},
            {type:'cut',player:1,path:[P(85,200),P(70,130),P(65,62)]}
          ]},
          {actions:[{type:'dribble',player:0,path:[P(430,200),P(398,118),P(332,80),P(296,68)]}]},
        ]},
    ]},
    { id:'top', name:'Top', plays:[
      { id:uid(), name:'Scissors',
        formation:[P(250,305),P(145,245),P(355,245)], ballStart:0,
        steps:[
          {actions:[{type:'pass',to:1}]},
          {actions:[{type:'screen',player:0,path:[P(250,305),P(318,268)]}]},
          {actions:[
            {type:'cut',player:2,path:[P(355,245),P(308,258),P(268,170),P(255,102)]},
            {type:'cut',player:0,path:[P(318,268),P(378,220)]}
          ]},
          {actions:[{type:'pass',to:2}]},
        ]},
      { id:uid(), name:'Handoff',
        formation:[P(250,305),P(145,245),P(355,245)], ballStart:0,
        steps:[
          {actions:[
            {type:'dribble',player:0,path:[P(250,305),P(305,280)]},
            {type:'cut',player:2,path:[P(355,245),P(330,272)]}
          ]},
          {actions:[{type:'pass',to:2}]},
          {actions:[
            {type:'dribble',player:2,path:[P(330,272),P(276,190),P(250,116)]},
            {type:'cut',player:0,path:[P(305,280),P(390,226)]}
          ]},
        ]},
      { id:uid(), name:'Back Screen',
        formation:[P(250,305),P(145,245),P(355,245)], ballStart:0,
        steps:[
          {actions:[{type:'pass',to:1}]},
          {actions:[{type:'screen',player:2,path:[P(355,245),P(296,288)]}]},
          {actions:[
            {type:'cut',player:0,path:[P(250,305),P(330,252),P(302,142),P(272,92)]},
            {type:'pass',to:0}
          ]},
        ]},
      { id:uid(), name:'Elbow Curl',
        formation:[P(250,305),P(145,245),P(355,245)], ballStart:0,
        steps:[
          {actions:[{type:'cut',player:1,path:[P(145,245),P(95,162),P(70,72)]}]},
          {actions:[{type:'dribble',player:0,path:[P(250,305),P(186,270)]}]},
          {actions:[
            {type:'cut',player:2,path:[P(355,245),P(300,192),P(262,122),P(250,92)]},
            {type:'pass',to:2}
          ]},
        ]},
    ]},
  ]};
}

export function validStore(d){
  return !!d && Array.isArray(d.sets) && d.sets.length === 2 &&
    d.sets.some(s => s && s.id === 'spread') && d.sets.some(s => s && s.id === 'top') &&
    d.sets.every(s => s && typeof s.id === 'string' && Array.isArray(s.plays) &&
      s.plays.every(p => p && typeof p.id === 'string' && typeof p.name === 'string' &&
        Array.isArray(p.formation) && p.formation.length === 3 &&
        p.formation.every(pt => pt && isFinite(pt.x) && isFinite(pt.y)) &&
        Number.isInteger(p.ballStart) && p.ballStart >= 0 && p.ballStart < 3 &&
        Array.isArray(p.steps) && p.steps.every(st => st && Array.isArray(st.actions) &&
          st.actions.every(a => a && (a.type === 'pass'
            ? (Number.isInteger(a.to) && a.to >= 0 && a.to < 3)
            : (['cut','dribble','screen'].indexOf(a.type) >= 0 &&
               Number.isInteger(a.player) && a.player >= 0 && a.player < 3 &&
               Array.isArray(a.path) && a.path.length >= 2 &&
               a.path.every(pt => pt && isFinite(pt.x) && isFinite(pt.y))))))));
}
