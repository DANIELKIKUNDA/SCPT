// Only the grammar below is interpreted. Source never runs in a host language.
export type Step={
 line:string;variables:string;output:string;hint:string
 target?:string;before?:number;value:number;calculation:string;spoken:string
}
export const samples=[
 ['Copier une valeur','int a = 8;\nint b = a;\na = a + 4;\nSystem.out.println(a);\nSystem.out.println(b);','a = 8\nb = a\na = a + 4\nprint(a)\nprint(b)','let a = 8;\nconst b = a;\na = a + 4;\nconsole.log(a);\nconsole.log(b);'],
 ['Échanger deux valeurs','int a = 3;\nint b = 7;\nint temp = a;\na = b;\nb = temp;\nSystem.out.println(a);\nSystem.out.println(b);','a = 3\nb = 7\ntemp = a\na = b\nb = temp\nprint(a)\nprint(b)','let a = 3;\nlet b = 7;\nconst temp = a;\na = b;\nb = temp;\nconsole.log(a);\nconsole.log(b);'],
 ['Priorité des opérations','int x = 2 + 3 * 4;\nint y = (2 + 3) * 4;\nSystem.out.println(x);\nSystem.out.println(y);','x = 2 + 3 * 4\ny = (2 + 3) * 4\nprint(x)\nprint(y)','const x = 2 + 3 * 4;\nconst y = (2 + 3) * 4;\nconsole.log(x);\nconsole.log(y);']
]
const reserved=new Set(('int class if else for while var const let void new print System console return true false null def None True False public static import in as break try catch double float switch case long short boolean byte char final this function pass or and not is do with raise async await yield abstract assert continue default enum export extends finally goto package private super throw throws typeof delete debugger from global nonlocal elif except lambda native strictfp').split(' '))
const format=(v:number)=>Object.is(v,-0)?0:v
export function run(id:number,code:string):Step[]{
 if(![0,1,2].includes(id))throw Error('Langage non reconnu.')
 const lines=code.trim().split(/\r?\n/)
 if(lines.length>7||lines.some(l=>l.length>32))throw Error('Maximum 7 lignes de 32 caractères.')
 const memory=new Map<string,number>(),constants=new Set<string>()
 const outputs:number[]=[]
 return lines.map((line,i)=>{
   const fail=(why:string):never=>{throw Error('Ligne '+(i+1)+' · '+why)}
   const text=line.trim()
   if(!text)return fail('Supprimez la ligne vide.')
   if(id!==1&&!text.endsWith(';'))return fail('Ajoutez le point-virgule en fin de ligne.')
   const src=id===1?text:text.slice(0,-1).trim()
   const show=[/^System\.out\.println\((.+)\)$/, /^print\((.+)\)$/, /^console\.log\((.+)\)$/][id].exec(src)
   const assignment=/^(?:(int|let|const)\s+)?([a-zA-Z]\w{0,7})\s*=\s*(.+)$/.exec(src)
   if(!show&&!assignment)return fail('Utilisez une affectation ou un affichage. Nom de 1 à 8 caractères.')
   const kind=assignment?.[1],name=assignment?.[2]
   const before=name?memory.get(name):undefined
   if(name){
     if(reserved.has(name))return fail('Nom réservé. Choisissez un autre nom.')
     if(kind&&(id===1||(id===0)!==(kind==='int')))return fail('Déclaration incompatible avec le langage choisi.')
     if(kind&&before!==undefined)return fail(name+' existe déjà. Retirez le mot '+kind+' pour modifier sa valeur.')
     if(!kind&&id!==1&&before===undefined)return fail('Déclarez '+name+' avec '+(id===0?'int':'let')+' avant de la modifier.')
     if(constants.has(name))return fail(name+' est constante. Utilisez let à la déclaration pour la modifier.')
   }
   const expression=(show?.[1]??assignment?.[3]??'').trim()
   if(/--|\+\+/.test(expression))return fail('Séparez les signes par un espace. Incréments non pris en charge.')
   const tokens=expression.match(/[a-zA-Z]\w*|\d+|[^\s]/g)??[]
   let pos=0
   const expanded:string[]=[]
   function checked(n:number){
     if(!Number.isInteger(n)||Math.abs(n)>9999999)return fail('Utilisez des entiers entre −9 999 999 et 9 999 999.')
     return format(n)
   }
   function take(){const token=tokens[pos++];expanded.push(token);return token}
   function atom():number{
     const t=take()
     if(!t)return fail('Il manque une valeur.')
     if(t==='('){
       const n=sum()
       if(take()!==')')return fail('Fermez la parenthèse.')
       return n
     }
     if(t==='-')return checked(-atom())
     if(/^(0|[1-9]\d*)$/.test(t))return checked(Number(t))
     if(!/^[a-zA-Z]/.test(t))return fail('Valeur invalide. Utilisez des entiers sans zéro initial.')
     const n=memory.get(t)
     if(n===undefined)return fail('Variable « '+t+' » inconnue. Donnez-lui une valeur avant cette ligne.')
     expanded[expanded.length-1]=n<0?'('+n+')':String(n)
     return n
   }
   function product(){
     let n=atom()
     while(['*','/','%'].includes(tokens[pos])){
       const op=take(),r=atom()
       if(op!=='*'&&!r)return fail('Division par zéro. Modifiez le diviseur.')
       if(op==='/'&&id!==0)return fail('Division entière réservée ici à Java. Utilisez +, −, * ou %.')
       n=checked(op==='*'?n*r:op==='/'?Math.trunc(n/r):id===1?((n%r)+r)%r:n%r)
     }
     return n
   }
   function sum(){
     let n=product()
     while(['+','-'].includes(tokens[pos])){
       const op=take(),r=product()
       n=checked(op==='+'?n+r:n-r)
     }
     return n
   }
   const value=sum()
   if(pos!==tokens.length)return fail('Vérifiez les opérateurs et les parenthèses. Appels de fonctions non pris en charge.')
   if(name){memory.set(name,value);if(kind==='const')constants.add(name)}
   else outputs.push(value)
   const calculation=expanded.join(' ').replaceAll('*','×').replaceAll('/','÷')
   const spokenExpr=expression.replaceAll('*',' fois ').replaceAll('+',' plus ').replaceAll('-',' moins ').replaceAll('/',' divisé par ').replaceAll('%',' modulo ').replaceAll('(',' ouvrir la parenthèse ').replaceAll(')',' fermer la parenthèse ').replace(/\s+/g,' ').trim()
   const spoken=!name?'La console affiche '+value+'.':(before===undefined?'':name+' valait '+before+'. ')+name+' reçoit '+spokenExpr+(expression===String(value)?'':', soit '+value)+'.'
   return {line,target:name,before,value,calculation,spoken,variables:Array.from(memory,([k,n])=>k+' = '+n).join('   '),output:outputs.join('   '),hint:name?name+' ← '+value:'Affichage de '+value}
 })
}
