// Each guide describes a task in the current view. A target is optional.
// When a control is absent (empty wardrobe, mobile layout, etc.) the step
// is still useful. The guide never clicks a control or changes an outfit.
export type Step = readonly [title:string,detail:string,target?:string]
export type Guide = {name:string;steps:readonly [Step,Step,...Step[]]}
export const guides = {
  overview:{name:"Overview",steps:[
    ["Start with your clothes","Use Add item for a photo or an image link. A top, a bottom and shoes are enough to try a first outfit.",".user-actions .add"],
    ["See what you own","Pick a category or a color to see the pieces behind the counts. Clear the filter to see everything again.",".summary-stats"],
    ["Find your way around","Open Menu to find your saved looks, calendar and shopping tools. Tap ? in any section to replay its guide.",".more-link"]
  ]},
  wardrobe:{name:"Wardrobe",steps:[
    ["Bring in your clothes","Choose Add item for one piece or Bulk add photos for several. Use one garment per photo.",".wardrobe-actions .bulk-action"],
    ["Find a favorite","Search for a name or brand. Tap a piece to try it on, or use its heart to keep it in Favorite clothes.",".collection-bar"],
    ["Keep your closet tidy","Use Manage to hide samples, review type examples or restore clothes from Trash.",'[aria-label="Manage wardrobe"]']
  ]},
  match:{name:"Mix & Match",steps:[
    ["Pick an occasion","Choose an occasion to narrow the outfits. Try Today for weather or Rediscover for pieces you rarely wear.",".tool-tabs"],
    ["Build around one piece","Choose Lock pieces to keep a favorite in every suggestion. Shuffle looks changes the combinations around it.",".filters .pin"],
    ["Keep a combination","Tap the heart to save a look. Open an outfit to try it on, customize it or put it on your calendar.",".outfits .love"]
  ]},
  today:{name:"Today",steps:[
    ["Dress for the weather","Set the weather and choose an occasion. Lock an item if you already know what you want to wear.",".mode-tip"],
    ["Plan or log your choice","Open a look and choose Plan or log this look. Mark it Worn once you actually wear it.",".outfits .love"]
  ]},
  rediscover:{name:"Rediscover",steps:[
    ["Give a piece another turn","Pick a rarely worn item to see outfits built around it. The count shows how often you have logged it.",".chosen-pieces"],
    ["Update the count","When you wear the combination, mark it Worn in Calendar. A future plan does not count as a wear."]
  ]},
  taste:{name:"Learn my taste",steps:[
    ["Rate a whole look","Choose My style or Pass for each combination. Undo lets you take back your last choice.",".taste-deck .deck-side"],
    ["Explain a pass","Pick a reason to refine similar suggestions. Choose Just this combination if the pieces work well separately."]
  ]},
  saved:{name:"Saved",steps:[
    ["Find outfits and pieces","Outfits holds looks you saved or created. Favorite clothes holds the individual items you marked with a heart.",".saved-switch"],
    ["Wear a look again","Open a saved outfit to try it on. You can change the pieces in the dressing room before saving another version."]
  ]},
  demoSaved:{name:"Saved looks",steps:[
    ["Keep a sample look","In the dressing room, choose Save look. Return here to see the outfits you have named.",".demo-tabs"],
    ["Try it another day","Reopen a look, compare it or plan it. Your demo outfits and plans disappear when you refresh."]
  ]},
  calendar:{name:"Outfit calendar",steps:[
    ["Choose your day","Tap a date in Month or switch to List to review your plans. A day can hold more than one outfit.",'[aria-label="Calendar view"]'],
    ["Plan the outfit","Choose Add outfit to combine pieces, reuse a saved look or bring in the current dressing room outfit.",".planner .heading .primary"],
    ["Log what you wore","Mark an outfit Worn after you use it. Copy repeats the look on another date. Undo can bring back a recent removal.",".planner-key"]
  ]},
  plan:{name:"Outfit details",steps:[
    ["Choose a date and a look","Pick pieces below, or switch to Saved looks or Dressing room. Tap a selected piece to remove it.",".planner-form .pills"],
    ["Record the right status","Choose Planned for later or Worn for today and past dates. Save outfit adds this entry to the day.",".form-keep"]
  ]},
  trip:{name:"Pack a trip",steps:[
    ["Set up your trip","Choose the departure date, number of days and occasion. Pick the weather before editing individual outfits.",".trip-setup"],
    ["Build a lighter bag","Pack light reuses more pieces. Add outfit gives you another look for a day. Swap changes just one outfit.",'[aria-label="Packing preference"]'],
    ["Keep the plan","Save the trip to keep the lineup and packing list. Choose Plan in calendar to put the outfits on their dates.",".travel-buttons"]
  ]},
  room:{name:"Dressing room",steps:[
    ["Try on a piece","Pick a category, then tap a clothing photo to wear it. Tap it again to take it off.",".closet-gallery .rack-tabs"],
    ["Complete the outfit","Complete look matches your pieces. Shuffle replaces the outfit. Undo brings it back.",".suggest-tools"],
    ["Check the fit","Drag the avatar in 3D to see the sides and back. Open Edit avatar to change the body or head. On a phone, look under Avatar.",'.phone-avatar, [aria-label="Edit avatar"]'],
    ["Keep the look","Open Style & fit, called On you on a phone, to pin or style pieces. Choose Save look to name the outfit.",".room-actions .primary"]
  ]},
  outfit:{name:"Style & fit",steps:[
    ["Keep your favorites","Pin a piece to keep it in suggestions. Use Swap one piece to change an unpinned item without changing the rest.",".swap-toggle"],
    ["Try a styling change","Open Style this outfit for options such as tucking a shirt or rolling cuffs. The choices depend on what you are wearing."],
    ["Compare or plan","Use Compare this look to set it beside another outfit, or Plan or log to choose a date.",".compare-foot"]
  ]},
  avatar:{name:"Edit avatar",steps:[
    ["Adjust the body","In Body, pick a build or use the sliders. Turn to the side to check the profile.",".avatar-tabs"],
    ["Make it yours","Open Head to change your hair and facial features. Use Before and After to compare edits with the starting avatar.",".avatar-tabs"],
    ["Keep your edits","Choose Save avatar to use the result. Back to clothes returns to your outfit.",".avatar-save"]
  ]},
  sizes:{name:"Try sizes",steps:[
    ["Choose a piece","Select something you are wearing. Pick a comparison such as size, cut or fabric when available.",".size-pieces"],
    ["Compare one change","Switch between the options and check the same area from the front and side. The preview estimates fit.",".size-tabs"],
    ["Leave the preview","Choose Done to return to clothes. A size trial alone does not update the wardrobe item."]
  ]},
  myPhoto:{name:"My photo",steps:[
    ["Start with a full view","Choose a front-facing photo with relaxed arms and visible feet. The try-on photo clears when you refresh the tab.",".pick-photo"],
    ["Place the clothes","Try on pieces, then open Align clothes. Choose a piece and adjust its position. These changes leave the avatar alone.",".adjust-pieces"]
  ]},
  compare:{name:"Compare outfits",steps:[
    ["Compare the same angle","Collect up to four looks with Compare this look. Switch from the grid to the rotating avatar to inspect them in 3D."],
    ["Choose a winner","Turn the avatar and switch outfits to keep the angle. Choose Try on to edit the look or Plan to pick a date."]
  ]},
  shopping:{name:"Shopping",steps:[
    ["Check before buying","Pick a type, color and fit for something you’re considering. Photo and price are optional. Run the check to see matching outfits.",".shop-form .source-kind"],
    ["Keep track of ideas","Set a priority and save the item to Wishlist. Check Wardrobe gaps for ideas that would unlock more looks.",".shopping .tool-tabs"]
  ]},
  gaps:{name:"Wardrobe gaps",steps:[
    ["Look for useful additions","Each suggestion shows how many new outfits that one piece could make. Compare your own wardrobe with the samples.",".shop-controls"],
    ["Explore an idea","Choose Check this item to inspect the combinations. Adjust the details to match an actual item before saving it.",".gap-grid .text"]
  ]},
  wishes:{name:"Wishlist",steps:[
    ["Start a shortlist","Use Check an item and Save to wishlist to add an idea. Higher priorities come first, then items with more outfits.",".shopping .tool-tabs"],
    ["Check again later","Choose Review & edit to test the piece against your current wardrobe. Update the priority or remove it from the list.",".gap-grid .text"]
  ]},
  memory:{name:"My sizes",steps:[
    ["Record how clothes fit","Open a piece in Wardrobe and include its brand and size. Mark it Tight, Just right or Loose."],
    ["Check the right brand","Look here for notes grouped by brand and type. Compare actual measurements when cuts differ.",".memory-grid"]
  ]},
  menu:{name:"Menu",steps:[
    ["Find a tool","Search for a task like “bulk upload”, “hair” or “trip”. On a keyboard, Ctrl or ⌘ plus K opens this menu.",".find-tools"],
    ["Jump to a section","Pick a tool to open it. Related help articles open in another tab so you can keep your place.",".menu-destinations h3"]
  ]},
  add:{name:"Add an item",steps:[
    ["Choose the photo type","Use Single item for a garment on its own. Choose Worn photo first if a person is wearing it.",".source-kind"],
    ["Bring in one photo","Upload a photo or paste a direct image link. Check the suggested cutout and use Refine cutout to repair edges.",".upload"],
    ["Confirm the details","Check the type, color and fit. Add a size if you know it, preview the piece on your avatar, then save.",'[aria-label="Item type"]']
  ]},
  edit:{name:"Edit item",steps:[
    ["Correct a detail","Check the type and fit. Use Refine cutout to adjust the saved edges or Change photo to replace the image.",".source-kind"],
    ["Review before saving","For supported pieces, compare Cutout and Flat lay. Check the preview on your avatar, then choose Save changes.",".draft-tabs"]
  ]},
  worn:{name:"Select the garment",steps:[
    ["Mark the fabric","Choose Keep and draw a short stroke inside the garment. Add a stroke on a contrasting print or a missed sleeve.",".label-tools button:first-child"],
    ["Separate the edges","Choose Remove and mark skin, background or other clothes that slipped in. Undo reverses the last stroke.",".label-tools button:last-child"],
    ["Check the cutout","Choose Review cutout. Switch between Kept and Removed to check the collar and sleeves, then choose Use cutout."]
  ]},
  refine:{name:"Refine cutout",steps:[
    ["Inspect the edges","Zoom in and use Move to pan. Check the neckline, cuffs and any open space between the sleeves and body.",'[aria-label="Zoom in"]'],
    ["Repair the fabric","In Brush, use Erase for leftover pixels or Restore for missing cloth. Undo reverses a stroke. Review before accepting."]
  ]},
  flat:{name:"Flat lay",steps:[
    ["Compare the shape","Switch between Cutout and Flat lay. Check the item type if the shape looks wrong. Hidden fabric is estimated.",'[aria-label="Garment shape"]'],
    ["Line up the fabric","Open Adjust flat lay to correct the center and width. On short sleeves, use Print angle and Print size for tilted or clipped art.",".flat-choice summary"],
    ["Check the result","Reset returns to the automatic estimate. Save the item to keep your choice. You can edit it again using the same cutout."]
  ]},
  bulk:{name:"Bulk add",steps:[
    ["Choose a batch","Select up to 24 photos, one piece per image. Use Worn photo for clothes on a person.",".batch-drop"],
    ["Check the queue","Open Review for uncertain items. Use Set types together to apply one type to several selected photos.",".batch-tools"],
    ["Save what is ready","Review the ready pieces before saving. The remaining photos stay in the queue so you can finish them here."]
  ]},
  back:{name:"Back detail",steps:[
    ["Choose a back","Match fabric estimates the back. Choose Plain for a solid color, or use a back image when available.",".panel-modes"],
    ["Line up the seams","For a back image, adjust scale and position. Check both sides of the preview before applying the change."]
  ]},
  item:{name:"Item details",steps:[
    ["Try it on or style it","Try on puts the piece on your avatar. Style this item builds outfit ideas around it when it is available.",".item-info .try-on"],
    ["Keep track of it","Tap the heart to find this piece in Favorite clothes. Plan or log this piece puts it on the calendar.",".item-info .plan-single"]
  ]},
  look:{name:"Outfit details",steps:[
    ["Inspect each piece","Open a piece to see its details. Try on & customize moves the combination into the dressing room.",".try-on"],
    ["Make it easy to find","Save outfit keeps the look in Saved. Choose Plan or log this look to use it on a particular day.",".plan-single"]
  ]},
  locks:{name:"Lock pieces",steps:[
    ["Pick your starting pieces","Choose pieces you want in every match. A one-piece replaces a separate top and bottom."],
    ["Change the mix","Apply your choices to see matching looks. Remove a lock above the results when you want more options."]
  ]},
  style:{name:"Style profile",steps:[
    ["Choose your styles","Pick up to three styles for this avatar. Start with the ones that reflect what you wear most."],
    ["Try new suggestions","Save your choices and check Mix & Match or Shopping. You can come back to adjust your preferences."]
  ]},
  manage:{name:"Manage wardrobe",steps:[
    ["Choose what you see","Hide samples to focus on your own clothes. Show them again here at any time.",".tools-choice"],
    ["Review your pieces","Open Type examples to improve suggestions, or Trash to restore pieces. To remove only some items, use Select items in Wardrobe."]
  ]},
  bin:{name:"Trash",steps:[
    ["Check the selection","Search for a piece and select the items you want back. Read the count on the restore button before continuing."],
    ["Restore before clearing","Restore the pieces you want to keep first. Empty Trash permanently deletes the remaining pieces and photos."]
  ]},
  examples:{name:"Type examples",steps:[
    ["Teach a type","Choose a clean cutout with the correct label. A second example with a different outline can help Drape recognize that type."],
    ["Test the suggestions","In Test photos, pick a type and try new photos. Compare the catalog suggestion with the result using your examples."]
  ]},
  laundry:{name:"Laundry",steps:[
    ["Set clothes aside","Select your own pieces in Wardrobe and choose Send to laundry. These pieces stay out of outfit suggestions while in the wash."],
    ["Bring them back","Use Mark clean once they’re ready. You can switch laundry tracking off in Settings under Wardrobe."]
  ]},
  settings:{name:"Settings",steps:[
    ["Choose your profile","Profile sets your avatar and which clothes you see. Body & sizes holds measurements for the selected avatar.",'[aria-label="Settings sections"] button'],
    ["Set your defaults","Wardrobe controls laundry and your starting collection. Dressing room controls 3D and movement. Save settings to keep edits."],
    ["Find help again","Open Account & sync to replay the welcome tutorial. Use the ? button in a section for its own walkthrough."]
  ]},
  demoSettings:{name:"Demo settings",steps:[
    ["Choose your avatar","Pick an avatar and the collection you want to browse. Choose Both to mix the two collections."],
    ["Experiment freely","Apply the choices to this demo. Refreshing resets the sample outfits, plans and avatar."]
  ]},
  admin:{name:"Admin changelog",steps:[
    ["Find an update","Search by checkpoint, version or feature. Filter by area or choose With notes to see known limits.",".release-filters"],
    ["Check a release","Open a checkpoint to inspect the result and checks. Use Beta review to record what still needs testing.",".release-lead"]
  ]}
} as const satisfies Record<string,Guide>

export type Topic=keyof typeof guides
export const destinations={"Overview":"overview","Wardrobe":"wardrobe","Mix & Match":"match","Dressing Room":"room",Saved:"saved",Calendar:"calendar",Shopping:"shopping"} as const satisfies Record<string,Topic>
export const matching={"Top picks":"match",Today:"today",Rediscover:"rediscover","Learn my taste":"taste","Pack a trip":"trip"} as const satisfies Record<string,Topic>
export const demoPages={room:"room",planner:"calendar",trip:"trip",saved:"demoSaved"} as const satisfies Record<string,Topic>

// Only flags are stored. Keep tutorials independent of wardrobe sync and
// of each other, including when two tabs open different sections at once.
export function guideFlags(scope:string,storage:Pick<Storage,"getItem"|"setItem">|undefined,memory:Map<string,string>){
  const prefix="drape.tour.1."+scope+"."
  function read(k:string){
    try{return storage?.getItem(prefix+k)??memory.get(prefix+k)}catch{return memory.get(prefix+k)}
  }
  function write(k:string,value:string){
    memory.set(prefix+k,value)
    try{storage?.setItem(prefix+k,value)}catch{/* Memory still covers this visit. */}
  }
  const automatic=()=>read("automatic")!=="off"
  return {
    automatic,
    enable:(on:boolean)=>write("automatic",on?"on":"off"),
    first:(topic:Topic)=>automatic()&&read(topic)!=="seen",
    seen:(topic:Topic)=>write(topic,"seen")
  }
}
