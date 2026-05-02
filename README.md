# Megamania Remake 🚀

Um jogo de tiro espacial de tela fixa (shmup) inspirado no clássico "Megamania" lançado para o Atari 2600. Este projeto foi desenvolvido inteiramente com **JavaScript Vanilla** utilizando a API do **HTML5 Canvas**, sem a necessidade de frameworks pesados de jogos ou arquivos de imagem/áudio externos.

## 🎮 Como Jogar

O objetivo é sobreviver o máximo possível aniquilando as ondas de inimigos enquanto gerencia a sua barra de energia (combustível). 

- **Movimentação:** Setas Direita e Esquerda do teclado.
- **Atirar:** Barra de Espaço.
- **Dica:** A sua energia cai constantemente. Eliminar todos os inimigos da tela restaura a sua barra de energia e avança para a próxima onda. Se a barra chegar a zero, você perde uma vida!

## 🛠️ Tecnologias Utilizadas

- **Vite:** Ferramenta de build e servidor de desenvolvimento local super rápido.
- **HTML5 Canvas:** Renderização 2D de alta performance.
- **Web Audio API:** Geração procedural (sintetizadores matemáticos) de todos os efeitos sonoros.
- **Vanilla JavaScript:** Lógica de jogo e física.
- **CSS3:** Estilização básica e importação da fonte pixelada ("Press Start 2P").

## 🧠 Entendendo o Código (Arquitetura)

Toda a lógica e "mágica" do jogo se encontra no arquivo `main.js`. Aqui estão os principais conceitos utilizados:

### 1. Game Loop e Delta Time (`dt`)
O coração do jogo é a função `gameLoop(timestamp)` que utiliza o `requestAnimationFrame` do navegador. Nós calculamos o **Delta Time (`dt`)**, que é a diferença de tempo entre o quadro (frame) atual e o anterior. 
Multiplicar a velocidade dos objetos pelo `dt` garante que a nave e os inimigos se movam na **mesma velocidade** em qualquer computador, independente do monitor ter 60Hz ou 144Hz.

### 2. Sprites Baseados em Matrizes (Sem Imagens!)
Para emular o visual 8-bit com perfeição e carregar o jogo instantaneamente, os gráficos não são arquivos `.png` ou `.jpg`. Eles são matrizes bidimensionais (Arrays de Arrays).
```javascript
// Exemplo do Sprite do Jogador:
[0,0,0,1,1,0,0,0],
[0,0,1,2,2,1,0,0],
[0,1,1,2,2,1,1,0],
// ... e assim por diante
```
A função `drawSprite` percorre essa matriz linha por linha. Onde há `0`, ela ignora. Onde há um número (`1`, `2`, `3`), ela desenha um quadrado colorido (simulando um pixel gigante) no Canvas usando `fillRect`.

### 3. Áudio Sintético (Web Audio API)
Nenhum arquivo `.mp3` ou `.wav` foi utilizado. Todos os sons do jogo são gerados nativamente pelo navegador:
- **Tiro:** Criamos um `Oscillator` (Oscilador) com onda quadrada (`square`) que cai rapidamente de uma frequência aguda (880Hz) para uma grave (110Hz).
- **Explosão Arcade:** Preenchemos um buffer de áudio com números aleatórios (Ruído Branco / White Noise) e aplicamos um filtro Passa-Baixa (`lowpass`) para abafar o som, criando aquele impacto característico de "chiado" retro.

### 4. Sistema de Colisão (AABB)
A detecção de colisão entre as balas e os inimigos (e entre inimigos e o jogador) utiliza um algoritmo clássico e extremamente rápido chamado **AABB** (*Axis-Aligned Bounding Box*). Ele basicamente cruza as coordenadas X e Y e as larguras/alturas (Width/Height) de dois retângulos para verificar se eles estão sobrepostos.

### 5. Classes e Entidades
O código segue o paradigma Orientado a Objetos de forma simples:
- **`Player`:** Controla o movimento, limites da tela e o `cooldown` (tempo de recarga) do tiro.
- **`Enemy`:** Define se o inimigo se move em Zigue-zague ou em Queda, e rebate nas bordas.
- **`Bullet`:** Um retângulo branco que só sobe e é destruído ao sair da tela.
- **`Particle`:** Blocos coloridos que voam para direções aleatórias quando uma explosão acontece, desaparecendo com o tempo (efeito de alfa/transparência).

## 🚀 Como rodar localmente

Se você clonou o repositório, basta seguir os passos:

1. Certifique-se de ter o [Node.js](https://nodejs.org/) instalado.
2. Instale as dependências:
```bash
npm install
```
3. Inicie o servidor de desenvolvimento:
```bash
npm run dev
```
4. Abra a URL informada no terminal (geralmente `http://localhost:5173/`).
