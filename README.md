# 🀽 Dominoes Play Assistant

A high-fidelity, premium real-time game state tracker and play recommendation engine for standard **Double-Six Dominoes** (28-tile set, values 0-6). Designed for speed, accessibility, and precision under competitive play conditions (e.g., 20-second turn limits).

Powered by an **Information Set Monte Carlo (ISMC)** simulation solver, the assistant calculates winning probabilities for each candidate move and provides contextual natural-language strategic recommendations.

---

## ✨ Key Features

*   **🔮 ISMC Play Recommendation**: Runs 800+ randomized game rollouts per move in real-time, simulating future trajectories using a pip-minimizing minimax heuristic to recommend the mathematically optimal play.
*   **📊 Card Estimator & Probability Tracker**: Computes live percentages showing the chance of the opponent holding each remaining card in the deck. Uses constraint satisfaction to automatically mark tiles as "impossible" for the opponent when they pass on specific open ends.
*   **⌨️ Keyboard Accessibility**: Completely keyboard-driven gameplay controls allow you to update the board state in under a second:
    *   `1` – `9` (and `0` for 10th card): Instantly select/deselect tiles in your hand.
    *   `ArrowLeft` / `L` & `ArrowRight` / `R`: Play your selected card to the Left or Right end of the board.
    *   `D`: Start card drawing mode.
    *   `P`: Pass turn when you have no legal moves.
    *   `Enter` / `Escape`: Save/close or cancel a boneyard card draw session.

*   **⚡ 1-Click Fast Data Entry**: Quick-action opponent columns rendered directly at the left and right ends of the board let you log opponent moves with a single click, plus direct "Opponent Passed ⊘" buttons within the selector box.
*   **🔄 Session-Based Drawing**: Prevents state synchronization bugs during rapid consecutive card drawing. Selected cards are cached in a temporary draw session with a live boneyard countdown before committing.
*   **🏆 Multi-Round Scoreboard**: Tracks scores across multiple rounds toward target limits (50, 100, 150, or 250 points) with score resolution modal prompts for blocked and domino game ends.
*   **↩️ Unlimited Undo/Redo**: Full history snapshots allow stepping backward to correct any recording mistakes.
*   **🎨 Premium Cyberpunk Dark Mode**: High-contrast, glassmorphic dark-theme UI featuring glowing 3D-molded domino tiles with color-coded, realistic pips grids.

---

## 🎮 Keyboard Controls Reference

### During Gameplay (Your Turn)
*   **Select Hand Tiles (Index)**: Press `1`–`9` (or `0` for the 10th tile) to select the corresponding tile in your hand (matching the small cyan badges on the tiles).
*   **Play Card**: Press `ArrowLeft` / `L` to place the selected tile on the left board end, or `ArrowRight` / `R` to play it on the right board end.
*   **Draw Card**: Press `D` to open the Draw panel.
*   **Pass Turn**: Press `P` if you have no playable moves.

### During Drawing
*   **Commit Draw**: Press `Enter` to commit the drawn tiles.
*   **Cancel Draw**: Press `Escape` to close/cancel the drawing modal.

---

## 🛠️ Installation & Setup

1.  **Clone the repository** and navigate to the project folder.
2.  **Install dependencies**:
    ```bash
    npm install
    ```
3.  **Start development server**:
    ```bash
    npm run dev
    ```
    Open `http://localhost:5173` (or the fallback port shown in the terminal) in your browser.
4.  **Build production version**:
    ```bash
    npm run build
    ```

---

## 🧠 Behind the Scenes: The AI Engine (ISMC)

In games with imperfect information (like Dominoes, where opponent hands and boneyard cards are hidden), standard minimax tree searches fail because the game tree is incomplete. The assistant solves this by running an **Information Set Monte Carlo (ISMC)** algorithm:

1.  **Determinization**: Before simulating, the engine creates a "possible world." It gathers all unknown tiles and distributes them randomly to the opponent's hand and the boneyard, respecting known constraints (e.g., the opponent cannot hold any values they have previously passed on).
2.  **Play Rollouts**: The engine simulates the rest of the game from that point 800+ times. During the simulation:
    *   Players select their best moves based on a heuristic prioritizing double tiles and high-pip tile dumps (minimizing penalties if blocked).
    *   Simulated players draw from the boneyard or pass correctly depending on the game rules.
3.  **Probability Computation**: The user's win-rates are averaged across all rollouts for each legal play option. The move with the highest winning chance is recommended in the HUD panel.

---

## 📂 Project Structure

```
├── src/
│   ├── components/
│   │   ├── AISuggestionPanel.tsx  # Renders the win-rate dial and strategic reasoning
│   │   ├── BoardView.tsx          # Displays the line of play and dropzones
│   │   ├── CardEstimator.tsx      # Renders the deck tracker and opponent odds
│   │   ├── HandSelector.tsx       # Initial game parameters and hand setup
│   │   └── TileView.tsx           # Custom pips grid generator for 3D dominoes
│   ├── dominoUtils.ts             # Core rules, constraints, and ISMC solver
│   ├── types.ts                   # TypeScript interfaces
│   ├── App.tsx                    # Main state orchestrator & layout controller
│   ├── index.css                  # Custom styling system and variables
│   └── main.tsx                   # React entry point
```

---

## 📄 License

This project is licensed under the MIT License.
