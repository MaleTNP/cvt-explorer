/* ---------- 1. LESSON CONTENT: edit the words here ---------- */
export const PARTS = {
  sun:     {name:'Sun gear',    color:'#ffcb3d', text:'The small gear in the centre. It meshes with every planet at once.'},
  planet:  {name:'Planet gears',color:'#f7f4ea', text:'Three equal gears that spin on their own pins and can also travel around the sun. Sharing the load between them lets a small gear set carry high torque.'},
  ring:    {name:'Ring gear',   color:'#ff6b57', text:'The outer gear, with its teeth on the inside. The planets roll around it.'},
  carrier: {name:'Carrier',     color:'#7fb8d6', text:'The frame that holds the planet pins. When the planets travel around the sun, the carrier turns with them.'}
};
// held = the part that stands still, input = driven part, output = result
export const MODES = {
  low:   {name:'Low',      input:'sun',    held:'ring',   output:'carrier', say:'The ring is held. The planets walk around inside it and turn the carrier slowly, with more torque.'},
  mid:   {name:'Medium',   input:'ring',   held:'sun',    output:'carrier', say:'The sun is held. The ring drives the planets around it, for a mild reduction.'},
  direct:{name:'Direct',   input:'sun',    held:null,     output:'carrier', say:'Two parts are locked together, so the whole set turns as one block.'},
  over:  {name:'Overdrive',input:'carrier',held:'sun',    output:'ring',    say:'The sun is held and the carrier drives. The ring turns faster than the input, with less torque.'},
  rev:   {name:'Reverse',  input:'sun',    held:'carrier',output:'ring',    say:'The carrier is held. The planets only spin in place, so they turn the ring backwards.'}
};
export const STEPS = [
  {title:'The sun turns the planets', mode:'low', show:['sun','planet'], text:'Power enters at the sun. Its teeth push the planets, which spin in the opposite direction.'},
  {title:'The ring stands still',     mode:'low', show:['planet','ring'],text:'The planets also mesh with the ring. Because it is held, they cannot just spin in place. They must roll along it.'},
  {title:'The carrier collects the motion', mode:'low', show:['planet','carrier'], text:'As the planets roll around, their pins pull the carrier with them. The carrier is the output, and it is slower and stronger than the sun.'},
  {title:'Hold a different part',     mode:'rev', show:['carrier','ring'],text:'Hold the carrier instead and the ring turns backwards. Automatic gearboxes change gear this way, using clutches and brakes to choose which part is held.'}
];
// Rule 1: ring = sun + 2 × planet.  Rule 2: (sun + ring) divides evenly by 3 planets.
export const SETS = [{s:18,p:18,r:54},{s:24,p:15,r:54},{s:30,p:12,r:54}];

/* ---------- 2. GEAR MATHS ---------- */
// One equation rules every planetary set:  S·sun + R·ring = (S + R)·carrier
export function speeds(mode, {s,r}){
  if(mode==='low')    return {sun:1, ring:0, carrier:s/(s+r)};
  if(mode==='mid')    return {sun:0, ring:1, carrier:r/(s+r)};
  if(mode==='direct') return {sun:1, ring:1, carrier:1};
  if(mode==='over')   return {sun:0, carrier:1, ring:(s+r)/r};
  return {sun:1, carrier:0, ring:-s/r};
}
