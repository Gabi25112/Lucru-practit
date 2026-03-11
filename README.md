# Cyber Arena Survival

Proiectul este un joc 2D HTML5 Canvas creat pentru tema "Cyber Arena Survival".

## Structură
- `index.html` - pagină principală cu structură semantică HTML5
- `css/style.css` - stiluri externe, include animații CSS3 și filtre
- `js/game.js` - logică jocului, clase OOP, buclă de joc
- `assets/` - resurse (imagini, sunete) trebuie populate

## Caracteristici
- Canvas fullscreen responsive
- Meniu principal animat, scor, cronometru, bară HP
- Personaj controlat cu WASD/săgeți, inamici generați dinamic
- Coliziuni matematice, FPS calculat în timp real
- Clase: Player, Enemy, Projectile, GameManager, EnemyBoss
- Utilizare `requestAnimationFrame`, `setTimeout`, `setInterval`
- Efecte CSS: blur, brightness, hue-rotate, drop-shadow
- Transformări canvas pentru proiectile rotite
- Salvare scor în `localStorage`
- Niveluri progresive, sunet, pauză (`P`), modul Dark/Neon

## Pornire
Deschide `index.html` în browser sau servește folderul cu un server local (VSCode Live Server, `npx serve`, `php -S localhost:8000` etc.).
În cazul în care foloseşti CLI asigură‑te că navighezi în folderul **CyberArena** — numele „lucru practic” conţine spaţii, ceea ce poate genera erori dacă comanda este emisă din alt director.

> Dacă folosești Live Server, deschide `index.html` din folderul proiectului.

## Adăugarea de resurse
Plasează sprite-urile PNG/SVG în `assets/images/` și fișierele audio în `assets/sounds/`. Codul presupune următoarele nume:
- `player.png` - sprite sheet jucător (4 cadre) *– opțional, deoarece sprite-ul este generat automat în cod.*
- `ambient.mp3` - muzică de fundal
- `hit.wav` - sunet lovitură
- `shoot.wav` - sunet lansare proiectil

Resursele nu sunt strict necesare: jocul funcționează imediat după descărcare. În lipsa sprite-ului, codul creează propriul sheet colorat; audio este redat doar dacă fișierele sunt accesibile și este ignorat în caz de eroare.

## Extindere și dezvoltare
Codul este comentat și modular; poți adăuga clase noi, niveluri, efecte particule, etc.

## Observații
Acest proiect respectă cerințele temei: fără framework-uri externe, structură clară HTML/CSS/JS și compatibilitate cu browsere moderne.

---

Succes la prezentare! 🎮