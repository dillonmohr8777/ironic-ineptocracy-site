import {Scene} from './Scene';
export function Sitter({name,ids}:{name:string;ids:string[]}){
 return <div className="sitter"><Scene kind="portrait" subject={ids[0]} priority label={'Portrait of '+name}/></div>
}
