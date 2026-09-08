const {PrismaClient} = require('@prisma/client');
const p = new PrismaClient();
p.user.count().then(c => {
  console.log('Users:', c);
  return p.node.count();
}).then(c => {
  console.log('Nodes:', c);
  return p.$disconnect();
}).catch(e => { console.error(e); process.exit(1); });