import {createElement} from 'react'
import {draw,topics,type Lab} from './atelier'
export function AtelierSlide({lab,p,portrait=false,reduced=false}:{lab:Lab;p:number;portrait?:boolean;reduced?:boolean}){
  const {W,H,shapes}=draw(lab,p,portrait,reduced)
  return <svg role="img" aria-label={topics[lab.id][0]} width="100%" height="100%" viewBox={'0 0 '+W+' '+H} xmlns="http://www.w3.org/2000/svg">
    {shapes.map(({tag,props,content},key)=>createElement(tag,{...props,key},content))}
  </svg>
}
