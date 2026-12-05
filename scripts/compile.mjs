import fs from 'node:fs';
import solc from 'solc';
export function compile() {
  const input = {language:'Solidity',sources:{'TimeCapsule.sol':{content:fs.readFileSync(new URL('../contracts/TimeCapsule.sol',import.meta.url),'utf8')}},settings:{optimizer:{enabled:true,runs:200},evmVersion:'shanghai',outputSelection:{'*':{'*':['abi','evm.bytecode.object']}}}};
  const output=JSON.parse(solc.compile(JSON.stringify(input)));
  for(const error of output.errors ?? []) { if(error.severity==='error') throw new Error(error.formattedMessage); }
  return output.contracts['TimeCapsule.sol'].TimeCapsule;
}
const artifact=compile();
fs.mkdirSync('artifacts',{recursive:true});
fs.writeFileSync('artifacts/TimeCapsule.json',JSON.stringify(artifact,null,2));
fs.writeFileSync('src/capsule-abi.json',JSON.stringify(artifact.abi));
console.log('TimeCapsule compiled successfully');
