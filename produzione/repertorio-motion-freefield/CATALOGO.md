# Catalogo Freefield

[Sorgente al commit f3d32ce](https://github.com/neuregex/freefield/tree/f3d32ce2e3128c58bb2fe38c8942edf87cdb2e4c)

Le categorie editoriali raggruppano le app per uso. I campi interni sono le sottocategorie. Gli ID identificano app e opzione anche quando nomi simili ricorrono in più workflow.

## Camera e inquadratura

### Angles (`angles`)

image · app con opzioni · [Manifest](upstream/angles/app.json)

- **Camera move** (opzione creativa o operativa, 10) · Move forward, Move back, Move left, Move right, Move up, Move down, Rotate 45° left, Rotate 45° right, Top-down view, Low angle

### Camera Copy (`camera-copy`)

video · app con opzioni · [Manifest](upstream/camera-copy/app.json)

- **Resolution (short side)** (parametro tecnico, 4) · 512 px, 544 px, 576 px, 720 px

### Camera Moves (`camera-moves`)

video · app con opzioni · [Manifest](upstream/camera-moves/app.json)

- **Camera move** (opzione creativa o operativa, 9) · Static (no move), Pan up, Pan down, Pan left, Pan right, Zoom in, Zoom out, Rotate counter-clockwise, Rotate clockwise
- **Width** (parametro tecnico, 5) · 480 px, 640 px, 720 px, 832 px, 960 px
- **Height** (parametro tecnico, 5) · 480 px, 640 px, 720 px, 832 px, 960 px
- **Length** (parametro tecnico, 2) · 3 s, 5 s
- **Preset del workflow** (configurazione del modello, 1) · Fast: 4 steps with the Lightning LoRAs (less motion, about 5x quicker)

### Cinema Studio (`cinema-studio`)

image · app con opzioni · [Manifest](upstream/cinema-studio/app.json)

- **Genre** (opzione creativa o operativa, 9) · General, Drama, Noir, Comedy, Horror, Action, Epic, Sci-fi, Western
- **Era** (opzione creativa o operativa, 10) · Any, 1920s, 1950s, 1960s, 1970s, 1980s, 1990s, 2000s, Present day, Future
- **Camera** (opzione creativa o operativa, 6) · Modular 8K Digital, Full-Frame Cine Digital, Grand Format 70mm Film, Studio Digital S35, Classic 16mm Film, Premium Large Format Digital
- **Lens** (opzione creativa o operativa, 11) · Creative Tilt Lens, Compact Anamorphic, Extreme Macro, 70s Cinema Prime, Classic Anamorphic, Premium Modern Prime, Warm Cinema Prime, Swirl Bokeh Portrait, Vintage Prime, Halation Diffusion, Clinical Sharp Prime
- **Focal length** (opzione creativa o operativa, 6) · 8 mm, 14 mm, 24 mm, 35 mm, 50 mm, 85 mm
- **Aperture** (opzione creativa o operativa, 3) · f/1.4, f/4, f/11
- **Lighting** (opzione creativa o operativa, 9) · Auto, Silhouette, Practicals, Window, Overhead, Backlight, Soft cross, Low key, Neon
- **Color palette** (opzione creativa o operativa, 13) · Auto, Teal and orange, Bleach bypass, Warm amber, Cold blue, Emerald and gold, Pastel, Neon night, Faded film, Monochrome, Sepia, Crimson, Earth tones
- **Aspect ratio** (parametro tecnico, 6) · 16:9, 21:9, 4:3, 1:1, 4:5, 9:16
- **Resolution** (parametro tecnico, 3) · 1K, 1.5K, 2K

### Cinema Studio Video (`cinema-video`)

video · app con opzioni · [Manifest](upstream/cinema-video/app.json)

- **Camera move** (opzione creativa o operativa, 33) · Static shot, Dolly in, Dolly out, Slow zoom in, Slow zoom out, Crash zoom, Dolly zoom, Pan left, Pan right, Whip pan, Tilt up, Tilt down, Truck left, Truck right, Slider left, Slider right, Arc left, Arc right, Pedestal up, Pedestal down, Crane up, Crane down, Tracking, Side tracking, Handheld, POV, Snorricam, Robot arm, Rack focus, Drone orbit, Aerial pullback, Helicopter shot, Bullet time
- **Tempo** (opzione creativa o operativa, 5) · Auto, Calm, Dynamic, Chaotic, Single shot
- **Genre** (opzione creativa o operativa, 9) · General, Drama, Noir, Comedy, Horror, Action, Epic, Sci-fi, Western
- **Era** (opzione creativa o operativa, 10) · Any, 1920s, 1950s, 1960s, 1970s, 1980s, 1990s, 2000s, Present day, Future
- **Camera** (opzione creativa o operativa, 6) · Modular 8K Digital, Full-Frame Cine Digital, Grand Format 70mm Film, Studio Digital S35, Classic 16mm Film, Premium Large Format Digital
- **Lens** (opzione creativa o operativa, 11) · Creative Tilt Lens, Compact Anamorphic, Extreme Macro, 70s Cinema Prime, Classic Anamorphic, Premium Modern Prime, Warm Cinema Prime, Swirl Bokeh Portrait, Vintage Prime, Halation Diffusion, Clinical Sharp Prime
- **Focal length** (opzione creativa o operativa, 6) · 8 mm, 14 mm, 24 mm, 35 mm, 50 mm, 85 mm
- **Aperture** (opzione creativa o operativa, 3) · f/1.4, f/4, f/11
- **Lighting** (opzione creativa o operativa, 9) · Auto, Silhouette, Practicals, Window, Overhead, Backlight, Soft cross, Low key, Neon
- **Color palette** (opzione creativa o operativa, 13) · Auto, Teal and orange, Bleach bypass, Warm amber, Cold blue, Emerald and gold, Pastel, Neon night, Faded film, Monochrome, Sepia, Crimson, Earth tones
- **Aspect ratio** (parametro tecnico, 6) · 16:9, 21:9, 4:3, 1:1, 3:4, 9:16

### Re-shoot (`reshoot`)

video · workflow dedicato · [Manifest](upstream/reshoot/app.json)

- **Controlli** · Your clip, Orbit (degrees), Height (degrees), Distance, Seconds to keep, Extra description (optional), Seed

### Shots (`shots`)

image · app con opzioni · [Manifest](upstream/shots/app.json)

- **Shot** (opzione creativa o operativa, 9) · Wide-angle, Close-up, Extreme close-up, Top-down, Low angle, Rotate 45° left, Rotate 45° right, Rotate 90° left, From behind

### Zooms (`zooms`)

image · app con opzioni · [Manifest](upstream/zooms/app.json)

- **Zoom** (opzione creativa o operativa, 5) · Much wider, Wider, Closer, Close-up, Extreme close-up

## Look, illustrazione e colore

### Burning Sunset (`burning-sunset`)

image · workflow dedicato · [Manifest](upstream/burning-sunset/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### 60s Cafe (`cafe-60s`)

image · workflow dedicato · [Manifest](upstream/cafe-60s/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Color Grade (`color-grade`)

image · app con opzioni · [Manifest](upstream/color-grade/app.json)

- **Look** (opzione creativa o operativa, 6) · Teal and orange, Warm vintage film, Cold noir, Pastel, High-contrast B&W, Golden hour

### Comic Book (`comic-book`)

image · workflow dedicato · [Manifest](upstream/comic-book/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Create Image (`create-image`)

image · app con opzioni · [Manifest](upstream/create-image/app.json)

- **Look** (opzione creativa o operativa, 18) · None, Disposable camera, Flash editorial, Black and white film, Warm vivid film, Muted cool film, Pastel film, 2000s digital camera, Old phone camera, Street photography, Theatrical light, Nature light, Underwater, Double exposure, Solarized, Candy pop, 80s horror, Y2K studio
- **Aspect ratio** (parametro tecnico, 10) · 1:1, 4:3, 3:4, 3:2, 2:3, 5:4, 4:5, 16:9, 9:16, 21:9
- **Resolution** (parametro tecnico, 3) · 1K, 1.5K, 2K

### Game Styles (`game-styles`)

image · app con opzioni · [Manifest](upstream/game-styles/app.json)

- **Game style** (opzione creativa o operativa, 12) · 16-bit platformer, Low-poly 90s console, Cel-shaded action, Isometric RPG, Voxel builder, Claymation adventure, Fighting game select screen, Visual novel, Neon cyberpunk shooter, Cozy farming sim, Kart racer, Survival horror

### Giallo Horror (`giallo`)

image · workflow dedicato · [Manifest](upstream/giallo/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Glitter Sticker (`glitter-sticker`)

image · workflow dedicato · [Manifest](upstream/glitter-sticker/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Image Effects (`image-effects`)

image · app con opzioni · [Manifest](upstream/image-effects/app.json)

- **Effect** (opzione creativa o operativa, 10) · Glitch, Double exposure, Neon outline, Pencil sketch, Watercolor, Pop art, Vintage film, Infrared, Anaglyph 3D, Thermal camera

### Mixed Media (`mixed-media`)

video · app con opzioni · [Manifest](upstream/mixed-media/app.json)

- **Look** (opzione creativa o operativa, 16) · Anime, Claymation, Watercolor, Comic book, Felt toy, Oil painting, Brick toy, Cyberpunk, Paper cutout, Pencil sketch, Film noir, Ukiyo-e, Stained glass, Low-poly 3D, Charcoal, Pop art
- **Resolution (short side)** (parametro tecnico, 4) · 448 px, 544 px, 576 px, 720 px

### Paint App (`paint-app`)

image · workflow dedicato · [Manifest](upstream/paint-app/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Pixel Game (`pixel-game`)

image · workflow dedicato · [Manifest](upstream/pixel-game/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Renaissance (`renaissance`)

image · workflow dedicato · [Manifest](upstream/renaissance/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Style Reference (`style-reference`)

image · app con opzioni · [Manifest](upstream/style-reference/app.json)

- **Aspect ratio** (parametro tecnico, 8) · 1:1 (Square), 2:3 (Portrait Photo), 3:2 (Photo), 3:4 (Portrait Standard), 4:3 (Standard), 9:16 (Portrait Widescreen), 16:9 (Widescreen), 21:9 (Ultrawide)

### Styles (`styles`)

image · app con opzioni · [Manifest](upstream/styles/app.json)

- **Style** (opzione creativa o operativa, 9) · Soft watercolor, Ink wash, Stippling, Kid's drawing, Neon drip, Rainy window, Retro anime, Sunset blur, Vintage tarot
- **Aspect ratio** (parametro tecnico, 8) · 1:1 (Square), 2:3 (Portrait Photo), 3:2 (Photo), 3:4 (Portrait Standard), 4:3 (Standard), 9:16 (Portrait Widescreen), 16:9 (Widescreen), 21:9 (Ultrawide)

## Effetti, trasformazioni e transizioni

### Bullet Time Scene (`bullet-time-scene`)

video · app con opzioni · [Manifest](upstream/bullet-time-scene/app.json)

- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1
- **Length** (parametro tecnico, 2) · 3 s, 5 s

### Bullet Time Splash (`bullet-time-splash`)

video · app con opzioni · [Manifest](upstream/bullet-time-splash/app.json)

- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1
- **Length** (parametro tecnico, 2) · 3 s, 5 s

### Bullet Time White (`bullet-time-white`)

video · app con opzioni · [Manifest](upstream/bullet-time-white/app.json)

- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1
- **Length** (parametro tecnico, 2) · 3 s, 5 s

### Chameleon (`chameleon`)

video · app con opzioni · [Manifest](upstream/chameleon/app.json)

- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1

### Cloud Surf (`cloud-surf`)

video · app con opzioni · [Manifest](upstream/cloud-surf/app.json)

- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1

### Effects (`effects`)

video · app con opzioni · [Manifest](upstream/effects/app.json)

- **Effect** (opzione creativa o operativa, 24) · Angry face, Crying, Laughing, Surrounded by puppies, Steam from nose and ears, Money rain, Cakeify, Hydraulic press, Deflate, Electrify, Explode, Inflate, Rotate 360°, Squish, 360° orbit, Arc shot, Bullet time, Car chase, Crane down, Crane over the head, Crane up, Crash zoom in, Dolly zoom, Hero run
- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1
- **Length** (parametro tecnico, 2) · 3 s, 5 s
- **Preset del workflow** (configurazione del modello, 1) · Fast: 6 steps with the lightx2v LoRA (about 6x quicker; the effect can come out weaker)

### Melting Doodle (`melting-doodle`)

video · app con opzioni · [Manifest](upstream/melting-doodle/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Transformations (`morph`)

video · app con opzioni · [Manifest](upstream/morph/app.json)

- **Transformation** (opzione creativa o operativa, 15) · Renaissance portrait, Red carpet, Selfie with younger self, Clones, Cartoon self, Marble statue, Eighty years old, Astronaut, Assassin, Baby, Bride, Classy, Princess, Robot face reveal, Knight in armour
- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1

### Roller Coaster (`roller-coaster`)

video · app con opzioni · [Manifest](upstream/roller-coaster/app.json)

- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1

### Smoke test (`smoke`)

utility · workflow dedicato · [Manifest](upstream/smoke/app.json)

- **Controlli** · Width, Height, Color (0xRRGGBB as integer)

### Smoke test (file input) (`smoke-invert`)

utility · workflow dedicato · [Manifest](upstream/smoke-invert/app.json)

- **Controlli** · Image

### Storm Creature (`storm-creature`)

video · app con opzioni · [Manifest](upstream/storm-creature/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Transitions (`transitions`)

video · workflow dedicato · [Manifest](upstream/transitions/app.json)

- **Controlli** · First frame, Last frame, Prompt, Effect strength, Seconds, Seed

### Clean Plate (`vfx-clean-plate`)

video · app con opzioni · [Manifest](upstream/vfx-clean-plate/app.json)

- **Resolution (short side)** (parametro tecnico, 4) · 448 px, 544 px, 576 px, 720 px

### Day to Night (`vfx-day-to-night`)

video · app con opzioni · [Manifest](upstream/vfx-day-to-night/app.json)

- **Resolution (short side)** (parametro tecnico, 4) · 448 px, 544 px, 576 px, 720 px

### Water Simulation (`vfx-water`)

video · app con opzioni · [Manifest](upstream/vfx-water/app.json)

- **Resolution (short side)** (parametro tecnico, 4) · 448 px, 544 px, 576 px, 720 px

### Volcano Ad (`volcano-ad`)

video · app con opzioni · [Manifest](upstream/volcano-ad/app.json)

- **Format** (parametro tecnico, 3) · 9:16, 16:9, 1:1

## Personaggi, volto e moda

### AI Influencer (`ai-influencer`)

image · app con opzioni · [Manifest](upstream/ai-influencer/app.json)

- **Character type** (opzione creativa o operativa, 9) · Human, Bold, Extreme, Insect, Frog, Cat, Dog, Rodent, Bird
- **Gender** (opzione creativa o operativa, 5) · Woman, Man, Trans man, Trans woman, Non-binary
- **Age** (opzione creativa o operativa, 4) · Any, Adult, Mature, Older
- **Origin** (opzione creativa o operativa, 8) · Any, African, East Asian, European, South Asian, Middle Eastern, Latin American, Mixed
- **Skin tone** (opzione creativa o operativa, 8) · Any, Porcelain, Fair, Olive, Tan, Brown, Deep brown, Ebony
- **Build** (opzione creativa o operativa, 7) · Any, Slim, Athletic, Muscular, Curvy, Heavyset, Bodybuilder
- **Height** (opzione creativa o operativa, 4) · Any, Average, Tall, Very tall
- **Proportions** (opzione creativa o operativa, 6) · Any, Long limbs, Short legs, Broad shoulders, Narrow waist, Egg-shaped
- **Hairstyle** (opzione creativa o operativa, 26) · Any, Long curly, Long straight, Short, Bob, Bald, Buzz cut, Bowl cut, Mullet, Braids, Pigtails, Afro, Mohawk, Voluminous waves, Beehive, Perm, Layered, Ringlets, Mushroom cut, Hair horns, Soft-serve swirl, Ball of curls, Two buns, Hair wings, Spikes, Side spiral
- **Hair color** (opzione creativa o operativa, 14) · Any, Jet black, Dark brown, Brown, Auburn, Red, Blonde, Platinum, Gray, White, Pastel pink, Lilac, Blue, Green
- **Head shape** (opzione creativa o operativa, 10) · Any, Long, Small, High forehead, Heavy brow, Chiseled jaw, Huge jaw, Round, Square, Heart
- **Neck** (opzione creativa o operativa, 4) · Any, Thick, Long, Short
- **Eye shape** (opzione creativa o operativa, 12) · Any, Almond, Round, Monolid, Close-set, Wide-set, Uneven, Big, Huge, Hooded, Upturned, Downturned
- **Eye color** (opzione creativa o operativa, 9) · Any, Black, Brown, Hazel, Green, Blue, Ice blue, Amber, Gray
- **Facial features** (opzione creativa o operativa, 24) · Freckles, Dimples, Dark circles, Rosy cheeks, High cheekbones, Full lips, Thick eyebrows, Beauty mark, Round nose, Button nose, Pointed nose, Tiny nose, Pouty lips, Small mouth, Wide mouth, Unibrow, Thin arched brows, Bushy brows, Protruding ears, Gap teeth, Buck teeth, Pointed chin, Receding chin, Big forehead
- **Facial hair** (opzione creativa o operativa, 9) · Any, Clean-shaven, Stubble, Full beard, Goatee, Mustache, Pencil mustache, Push-broom, Braided beard
- **Distinctive traits** (opzione creativa o operativa, 14) · Different eye colors, Small face tattoo, Nose piercing, Ear piercings, Eyebrow slits, Bleached brows, No eyebrows, Gold grill, Braces, Eyebrow scar, Face gems, Elf ears, Long lashes, Nose strip
- **Style** (opzione creativa o operativa, 9) · Any, Casual, Streetwear, Retro, Sporty, Y2K, Theatrical, Gothic, Suit
- **Accessories** (opzione creativa o operativa, 5) · Glasses, Headphones, Jewelry, Hat, Bag
- **Scene** (opzione creativa o operativa, 6) · Studio, Fitness, Travel, Fashion, Food, Tech
- **Aspect ratio** (parametro tecnico, 10) · 1:1, 4:3, 3:4, 3:2, 2:3, 5:4, 4:5, 16:9, 9:16, 21:9
- **Resolution** (parametro tecnico, 3) · 1K, 1.5K, 2K

### AI Influencer · Your Photo (`ai-influencer-photo`)

image · app con opzioni · [Manifest](upstream/ai-influencer-photo/app.json)

- **Hairstyle** (opzione creativa o operativa, 26) · Any, Long curly, Long straight, Short, Bob, Bald, Buzz cut, Bowl cut, Mullet, Braids, Pigtails, Afro, Mohawk, Voluminous waves, Beehive, Perm, Layered, Ringlets, Mushroom cut, Hair horns, Soft-serve swirl, Ball of curls, Two buns, Hair wings, Spikes, Side spiral
- **Hair color** (opzione creativa o operativa, 14) · Any, Jet black, Dark brown, Brown, Auburn, Red, Blonde, Platinum, Gray, White, Pastel pink, Lilac, Blue, Green
- **Build** (opzione creativa o operativa, 7) · Any, Slim, Athletic, Muscular, Curvy, Heavyset, Bodybuilder
- **Facial hair** (opzione creativa o operativa, 9) · Any, Clean-shaven, Stubble, Full beard, Goatee, Mustache, Pencil mustache, Push-broom, Braided beard
- **Facial features** (opzione creativa o operativa, 24) · Freckles, Dimples, Dark circles, Rosy cheeks, High cheekbones, Full lips, Thick eyebrows, Beauty mark, Round nose, Button nose, Pointed nose, Tiny nose, Pouty lips, Small mouth, Wide mouth, Unibrow, Thin arched brows, Bushy brows, Protruding ears, Gap teeth, Buck teeth, Pointed chin, Receding chin, Big forehead
- **Distinctive traits** (opzione creativa o operativa, 14) · Different eye colors, Small face tattoo, Nose piercing, Ear piercings, Eyebrow slits, Bleached brows, No eyebrows, Gold grill, Braces, Eyebrow scar, Face gems, Elf ears, Long lashes, Nose strip
- **Style** (opzione creativa o operativa, 9) · Any, Casual, Streetwear, Retro, Sporty, Y2K, Theatrical, Gothic, Suit
- **Accessories** (opzione creativa o operativa, 5) · Glasses, Headphones, Jewelry, Hat, Bag
- **Scene** (opzione creativa o operativa, 6) · Studio, Fitness, Travel, Fashion, Food, Tech

### Consistent Character (`character`)

image · workflow dedicato · [Manifest](upstream/character/app.json)

- **Controlli** · Reference photo, New scene, Steps, Seed

### Character (3 Photos) (`character-3`)

image · app con opzioni · [Manifest](upstream/character-3/app.json)

- **Aspect ratio** (parametro tecnico, 10) · 1:1, 4:3, 3:4, 3:2, 2:3, 5:4, 4:5, 16:9, 9:16, 21:9
- **Resolution** (parametro tecnico, 3) · 1K, 1.5K, 2K

### Character Swap (`character-swap`)

image · workflow dedicato · [Manifest](upstream/character-swap/app.json)

- **Controlli** · Scene photo, Photo of the new person, Extra direction, Steps, Seed

### Commercial Faces (`commercial-faces`)

image · app con opzioni · [Manifest](upstream/commercial-faces/app.json)

- **Campaign** (opzione creativa o operativa, 4) · Sportswear, Skincare advert, Corporate brochure, Fashion editorial

### Face Swap (`face-swap`)

image · workflow dedicato · [Manifest](upstream/face-swap/app.json)

- **Controlli** · Photo to edit, Photo of the face, Extra direction, Steps, Seed

### Fashion Factory (`fashion-factory`)

image · app con opzioni · [Manifest](upstream/fashion-factory/app.json)

- **Scene** (opzione creativa o operativa, 4) · Studio cyclorama, City street, golden hour, Minimalist loft, Runway

### Studio Headshot (`headshot`)

image · app con opzioni · [Manifest](upstream/headshot/app.json)

- **Backdrop** (opzione creativa o operativa, 4) · Light grey, Dark charcoal, Office, blurred, Outdoor bokeh
- **Outfit** (opzione creativa o operativa, 4) · Navy blazer, Black turtleneck, Linen shirt, As in the photo

### Idol (`idol`)

video · app con opzioni · [Manifest](upstream/idol/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Mascot (`mascot`)

image · app con opzioni · [Manifest](upstream/mascot/app.json)

- **Mascot** (opzione creativa o operativa, 4) · Lion, Eagle, Bulldog, Bear

### Outfit Shot (`outfit-shot`)

image · app con opzioni · [Manifest](upstream/outfit-shot/app.json)

- **Pose** (opzione creativa o operativa, 3) · Standing, Walking, On a stool

### Outfit Swap (`outfit-swap`)

image · workflow dedicato · [Manifest](upstream/outfit-swap/app.json)

- **Controlli** · Your photo, Photo of the outfit, Extra direction, Steps, Seed

### Outfit Vending (`outfit-vending`)

image · workflow dedicato · [Manifest](upstream/outfit-vending/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Plushie (`plushie`)

image · workflow dedicato · [Manifest](upstream/plushie/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Recast (`recast`)

video · app con opzioni · [Manifest](upstream/recast/app.json)

- **Mode** (opzione creativa o operativa, 2) · Replace: your character takes their place in the video, Animate: your character's own image moves like the video
- **Width** (parametro tecnico, 5) · 512 px, 640 px, 832 px, 896 px, 1024 px
- **Height** (parametro tecnico, 5) · 512 px, 640 px, 832 px, 896 px, 1024 px

### Skin Enhancer (`skin-enhancer`)

image · workflow dedicato · [Manifest](upstream/skin-enhancer/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Style Snap (`style-snap`)

image · app con opzioni · [Manifest](upstream/style-snap/app.json)

- **Style** (opzione creativa o operativa, 6) · Streetwear, Business formal, Evening gala, Athleisure, Vintage 70s, Minimal monochrome

### Virtual Try-On (`try-on`)

image · workflow dedicato · [Manifest](upstream/try-on/app.json)

- **Controlli** · Your photo, Garment photo, Extra direction, Steps, Seed

## Pubblicità, poster e fotografia

### Behind the Scenes (`behind-the-scenes`)

video · app con opzioni · [Manifest](upstream/behind-the-scenes/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Billboard (`billboard`)

image · app con opzioni · [Manifest](upstream/billboard/app.json)

- **Where** (opzione creativa o operativa, 3) · Skyscraper at night, Highway at dusk, Rainy city square

### Fridge Ad (`fridge-ad`)

image · workflow dedicato · [Manifest](upstream/fridge-ad/app.json)

- **Controlli** · Product photo, Extra direction, Steps, Seed

### Giant Product (`giant-product`)

image · app con opzioni · [Manifest](upstream/giant-product/app.json)

- **Time of day** (opzione creativa o operativa, 3) · Sunset, Night, city lights, Foggy morning

### Graffiti Ad (`graffiti-ad`)

image · workflow dedicato · [Manifest](upstream/graffiti-ad/app.json)

- **Controlli** · Product photo, Extra direction, Steps, Seed

### J-Magazine (`j-magazine`)

image · workflow dedicato · [Manifest](upstream/j-magazine/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### J-Poster (`j-poster`)

image · workflow dedicato · [Manifest](upstream/j-poster/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Kick Ad (`kick-ad`)

video · app con opzioni · [Manifest](upstream/kick-ad/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Macro Product (`macro-product`)

image · workflow dedicato · [Manifest](upstream/macro-product/app.json)

- **Controlli** · Product photo, Extra direction, Steps, Seed

### Macro Scene (`macro-scene`)

image · app con opzioni · [Manifest](upstream/macro-scene/app.json)

- **Setting** (opzione creativa o operativa, 4) · Wet black stone, Green leaves, Sand at golden hour, Ice and frost

### Magic Button (`magic-button`)

video · app con opzioni · [Manifest](upstream/magic-button/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Meme Generator (`meme`)

image · app con opzioni · [Manifest](upstream/meme/app.json)

- **Aspect ratio** (parametro tecnico, 10) · 1:1, 4:3, 3:4, 3:2, 2:3, 5:4, 4:5, 16:9, 9:16, 21:9
- **Resolution** (parametro tecnico, 3) · 1K, 1.5K, 2K

### Moodboard (`moodboard`)

image · app con opzioni · [Manifest](upstream/moodboard/app.json)

- **Aspect ratio** (parametro tecnico, 10) · 1:1, 4:3, 3:4, 3:2, 2:3, 5:4, 4:5, 16:9, 9:16, 21:9
- **Resolution** (parametro tecnico, 3) · 1K, 1.5K, 2K

### Street Mural (`mural`)

image · workflow dedicato · [Manifest](upstream/mural/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Packshot (`packshot`)

image · app con opzioni · [Manifest](upstream/packshot/app.json)

- **Backdrop** (opzione creativa o operativa, 4) · Dark charcoal, Clean white, Deep blue, Warm beige

### Photodump (`photodump`)

image · app con opzioni · [Manifest](upstream/photodump/app.json)

- **Aesthetic** (opzione creativa o operativa, 6) · City nights, Beach trip, Cozy home, Weekend outdoors, Mexico City, Flash editorial

### Poster (`poster`)

image · workflow dedicato · [Manifest](upstream/poster/app.json)

- **Controlli** · Product photo, Headline, Extra direction, Steps, Seed

### Product Shot (`product-shot`)

image · app con opzioni · [Manifest](upstream/product-shot/app.json)

- **Scene** (opzione creativa o operativa, 7) · Marble pedestal, Wet stone, dramatic, Morning table, Splash, Beach, Pastel set, In hand, street

### Truck Ad (`truck-ad`)

video · app con opzioni · [Manifest](upstream/truck-ad/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### UGC Shot (`ugc-shot`)

image · app con opzioni · [Manifest](upstream/ugc-shot/app.json)

- **Where** (opzione creativa o operativa, 3) · Bright kitchen, Cafe table, Outdoors in a park

### Victory Card (`victory-card`)

image · workflow dedicato · [Manifest](upstream/victory-card/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

## Generazione e compositing

### Brick Toy (`brick-toy`)

image · workflow dedicato · [Manifest](upstream/brick-toy/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### 3D Figure (`figure-3d`)

image · workflow dedicato · [Manifest](upstream/figure-3d/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Genjutsu (`genjutsu`)

video · app con opzioni · [Manifest](upstream/genjutsu/app.json)

- **Resolution (short side)** (parametro tecnico, 4) · 448 px, 544 px, 576 px, 720 px

### H3 Photo to Video (`h3-photo`)

video · workflow dedicato · [Manifest](upstream/h3-photo/app.json)

- **Controlli** · Photo, What happens, Duration (s), Steps, Seed

### H3 Video (`h3-video`)

video · app con opzioni · [Manifest](upstream/h3-video/app.json)

- **Format** (parametro tecnico, 4) · 16:9, 9:16, 1:1, 4:3

### Micro-Beasts (`micro-beasts`)

image · app con opzioni · [Manifest](upstream/micro-beasts/app.json)

- **Animals** (opzione creativa o operativa, 4) · Hamsters and kittens, Ducklings and bunnies, Tiny puppies, Baby otters

### Layout Image (`moss-image`)

image · app con opzioni · [Manifest](upstream/moss-image/app.json)

- **Width** (parametro tecnico, 4) · 768, 1024, 1280, 1536
- **Height** (parametro tecnico, 4) · 768, 1024, 1280, 1536

### 3D Render (`render-3d`)

image · workflow dedicato · [Manifest](upstream/render-3d/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Sketch to Real (`sketch-to-real`)

image · workflow dedicato · [Manifest](upstream/sketch-to-real/app.json)

- **Controlli** · Your sketch, Extra direction, Steps, Seed

### Image to Video (`video`)

video · app con opzioni · [Manifest](upstream/video/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Text to Video (`video-t2v`)

video · app con opzioni · [Manifest](upstream/video-t2v/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### What's Next (`whats-next`)

image · app con opzioni · [Manifest](upstream/whats-next/app.json)

- **Continuation** (opzione creativa o operativa, 8) · Pull back to reveal, Push in to a close-up, Pan right, Someone enters, Dusk falls, Rain starts, Tilt up to the sky, Reverse angle

### Z-Image Turbo (`z-image`)

image · app con opzioni · [Manifest](upstream/z-image/app.json)

- **Width** (parametro tecnico, 4) · 768, 1024, 1280, 1536
- **Height** (parametro tecnico, 4) · 768, 1024, 1280, 1536

## Audio, parlato e formato video

### ASMR Host (`asmr-host`)

video · app con opzioni · [Manifest](upstream/asmr-host/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### ASMR Product (`asmr-product`)

video · app con opzioni · [Manifest](upstream/asmr-product/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### ASMR Whisper (`asmr-whisper`)

video · app con opzioni · [Manifest](upstream/asmr-whisper/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Dub (`dub`)

video · app con opzioni · [Manifest](upstream/dub/app.json)

- **Resolution (short side)** (parametro tecnico, 4) · 448 px, 544 px, 576 px, 720 px

### Japanese Show (`japanese-show`)

image · workflow dedicato · [Manifest](upstream/japanese-show/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Mukbang (`mukbang`)

video · app con opzioni · [Manifest](upstream/mukbang/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Music (`music`)

audio · workflow dedicato · [Manifest](upstream/music/app.json)

- **Controlli** · Style, Lyrics (optional), Max seconds, Seed

### Rap Video (`rap-video`)

video · app con opzioni · [Manifest](upstream/rap-video/app.json)

- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Sound Effects (`sfx`)

audio · app con opzioni · [Manifest](upstream/sfx/app.json)

- **Category** (opzione creativa o operativa, 4) · Music, Instrument, SFX, One-shot

### Speak (`speak`)

video · app con opzioni · [Manifest](upstream/speak/app.json)

- **Voice** (opzione creativa o operativa, 6) · Warm, female, Calm, male, Excited, Whisper, News anchor, Relaxed
- **Aspect ratio** (parametro tecnico, 6) · 16:9, 9:16, 1:1, 4:3, 3:4, 21:9

### Talking Avatar (`talking`)

video · workflow dedicato · [Manifest](upstream/talking/app.json)

- **Controlli** · Portrait, Voice or song, Describe the performance, Must not appear, Audio start (seconds), Seconds, Enhance prompt, Seed

## Post-produzione e strumenti

### Breakdown (`breakdown`)

image · workflow dedicato · [Manifest](upstream/breakdown/app.json)

- **Controlli** · Your photo, Extra direction, Steps, Seed

### Depth Map (`depth-map`)

image · app con opzioni · [Manifest](upstream/depth-map/app.json)

- **Map** (opzione creativa o operativa, 4) · Depth, colored, Depth, grayscale, Normal map (OpenGL), Normal map (DirectX)

### Edit Image (`edit`)

image · workflow dedicato · [Manifest](upstream/edit/app.json)

- **Controlli** · Photo, What should change?, Steps, Seed

### Edit Text (`edit-text`)

image · workflow dedicato · [Manifest](upstream/edit-text/app.json)

- **Controlli** · Image with text, Text to replace, New text, Extra direction, Steps, Seed

### Expand Image (`expand-image`)

image · app con opzioni · [Manifest](upstream/expand-image/app.json)

- **Expand** (opzione creativa o operativa, 3) · Zoom out, Wider, Taller

### Extend Video (`extend-video`)

video · workflow dedicato · [Manifest](upstream/extend-video/app.json)

- **Controlli** · Your clip, What happens next, Seconds to add, Steps, Seed

### Inpaint (`inpaint`)

image · workflow dedicato · [Manifest](upstream/inpaint/app.json)

- **Controlli** · Photo, Area to change, What goes there, Steps, Seed

### Motion Transfer (`motion-transfer`)

video · workflow dedicato · [Manifest](upstream/motion-transfer/app.json)

- **Controlli** · Character, Driving clip, Character description, Action

### Reframe (`reframe`)

video · app con opzioni · [Manifest](upstream/reframe/app.json)

- **New aspect ratio** (parametro tecnico, 6) · 9:16  (1088×1920), 16:9  (1920×1088), 1:1  (1408×1408), 4:5  (1216×1536), 4:3  (1472×1088), 21:9  (2048×896)

### Relight (`relight`)

image · app con opzioni · [Manifest](upstream/relight/app.json)

- **Light** (opzione creativa o operativa, 8) · Single light (use the controls), Golden hour, Blue hour, Neon night, Studio softbox, Dramatic key light, Overcast, Candlelight
- **Direction** (opzione creativa o operativa, 7) · Any, Above, Front, Left, Right, Behind, Below
- **Softness** (opzione creativa o operativa, 3) · Any, Soft, Hard
- **Brightness** (opzione creativa o operativa, 3) · Any, Dim, Bright
- **Light color** (opzione creativa o operativa, 12) · Any, White, Warm, Cool, Red, Orange, Yellow, Green, Cyan, Blue, Purple, Pink

### Remove Background (`remove-bg`)

image · workflow dedicato · [Manifest](upstream/remove-bg/app.json)

- **Controlli** · Image

### SDR to HDR (`sdr-hdr`)

video · app con opzioni · [Manifest](upstream/sdr-hdr/app.json)

- **Resolution (short side)** (parametro tecnico, 3) · 544 px, 720 px, 1080 px

### Smooth & Slow-mo (`smooth`)

utility · app con opzioni · [Manifest](upstream/smooth/app.json)

- **Frames between frames** (parametro tecnico, 4) · 2x, 3x, 4x, 8x
- **Result** (opzione creativa o operativa, 2) · Smoother: same length, higher frame rate, Slow motion: same frame rate, longer clip

### Upscale Image (`upscale`)

image · app con opzioni · [Manifest](upstream/upscale/app.json)

- **Scale** (parametro tecnico, 2) · 2×, 4×

### Upscale Video (`upscale-video`)

video · workflow dedicato · [Manifest](upstream/upscale-video/app.json)

- **Controlli** · Clip, Seed

### Video Background Remover (`video-remove-bg`)

video · app con opzioni · [Manifest](upstream/video-remove-bg/app.json)

- **Background** (opzione creativa o operativa, 4) · Green screen, White, Black, Blue screen

