import {existsSync} from 'node:fs';
import data from './pictures.json';
export type Picture=keyof typeof data;
export const pictures=data;
/** Only pictures that shipped with both the photograph and its geometry are placed. */
export const has=(id:string):id is Picture=>id in data&&existsSync('public/scenes/'+id+'.webp')&&existsSync('public/scenes/'+id+'-z.bin');
export const gallery=(Object.keys(data) as Picture[]).filter(has);
