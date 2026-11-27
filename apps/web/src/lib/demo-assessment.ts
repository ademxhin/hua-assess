export const demoQuestions = [
  {id:1,type:"single_choice",chapter:"Application layer",text:{el:"Ποιο πρωτόκολλο αντιστοιχίζει ονόματα χώρου σε διευθύνσεις IP;",en:"Which protocol maps domain names to IP addresses?"},options:[{id:"dns",text:"DNS"},{id:"http",text:"HTTP"},{id:"tcp",text:"TCP"}],correct:"dns"},
  {id:2,type:"single_choice",chapter:"Transport layer",text:{el:"Ποιο πρωτόκολλο μεταφοράς παρέχει αξιόπιστη, προσανατολισμένη σε σύνδεση επικοινωνία;",en:"Which transport protocol provides reliable, connection-oriented communication?"},options:[{id:"udp",text:"UDP"},{id:"tcp",text:"TCP"},{id:"icmp",text:"ICMP"}],correct:"tcp"},
  {id:3,type:"open_ended",chapter:"Data representation",text:{el:"Ποια είναι η δεκαδική τιμή του δεκαεξαδικού 0x10;",en:"What is the decimal value of hexadecimal 0x10?"},options:[],correct:"16"},
] as const;

export function publicQuestions(){return demoQuestions.map(({correct,...question})=>question)}

