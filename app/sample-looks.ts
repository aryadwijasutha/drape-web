import type {Section} from "./catalog"

export const looks=[
  {section:"Men",name:"Weekend ease",pieces:["olive","khaki","white","shades"],alt:"Olive camp shirt, pleated chinos, white leather sneakers and sunglasses",palette:["#5a6348","#d8c6a9","#fff","#68452d"]},
  {section:"Women",name:"Dinner date",pieces:["rose","satin","heel","purse"],alt:"Rose blouse, satin skirt, heels and a burgundy bag",palette:["#d99399","#292a31","#e1c19d","#7e3345"]},
  {section:"Men",name:"Slow Sunday",pieces:["knit","denim","runner","cap"],alt:"Cream polo, blue jeans, trainers and a navy cap",palette:["#f7f1d9","#4f7190","#a9adaf","#212640"]},
  {section:"Men",name:"Office hours",pieces:["oxford","navy","loafer","watch"],alt:"Pinstripe Oxford, tailored trousers, penny loafers and a leather watch",palette:["#a0bddc","#262b47","#743f2d","#c49c73"]}
] satisfies {section:Section;name:string;pieces:string[];alt:string;palette:string[]}[]
