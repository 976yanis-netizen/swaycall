import Image from "next/image";
import { ArrowDown, Bookmark } from "lucide-react";
import { LogoMark } from "@/components/brand/logo";
import { Key } from "../landing/call-scene";
import { PORTRAITS } from "../landing/scene-bits";
import { stories, type Story } from "./stories";
import styles from "./conversation.module.css";

export function Reply({ story }: {story: Story}) {
 const [before, after] = story.reply.split(story.emphasis);
 return <>{before}<Key>{story.emphasis}</Key>{after}</>;
}

function Signal() {
 const bars=[3,6,12,7,18,24,16,8,12,5,3,7,12,8,18,14,9,5,8,15,20,11,7,4,9,6,3];
 return <svg viewBox="0 0 108 28" aria-hidden="true" width="108" height="28">
 {bars.map((h,i)=><path key={i} d={`M${2+i*4} ${14-h/2} v${h}`} stroke="currentColor" opacity={i>20?0.34:1} strokeLinecap="round" strokeWidth="2.25"/>)}
 </svg>;
}

export function Speaker({story}:{story:Story}) {
 const [name,company]=story.person.split(" · ");
 return <div className={styles.speaker}>
  <Image src={PORTRAITS[story.portrait]+"-avatar.webp"} width={48} height={48} alt="" />
  <div><strong>{name}</strong><span>{company}</span></div>
  <Signal />
 </div>;
}

export function Prompt({story,en=false}:{story:Story;en?:boolean}) {
 return <div className={styles.prompt}>
   <div><LogoMark className="size-5"/>SwayCall <span>{en?"Say":"À dire"}</span></div>
   <blockquote>{en?"“":"« "}<Reply story={story} />{en?"”":" »"}</blockquote>
 </div>;
}

/** Deux instants de la même conversation reliés par le besoin exprimé. */
export function Conversation({story=stories[0]}:{story?:Story}){
 return <figure className={styles.scene}>
   <div className={styles.flow}>
     <div className={styles.source}>
      <Speaker story={story}/>
      <blockquote>« {story.objection} »</blockquote>
      <div className={styles.memory}><Bookmark size={16}/><span><b>Besoin identifié</b> · {story.need}</span></div>
     </div>
     <div className={styles.connection}><ArrowDown size={18}/></div>
     <Prompt story={story}/>
   </div>
 </figure>
}
