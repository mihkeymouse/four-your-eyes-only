import { App } from '@slack/bolt';
import { config } from 'dotenv';

config();

const app = new App({
    token: process.env.SLACK_BOT_TOKEN!,
    signingSecret: process.env.SLACK_SIGNING_SECRET!,
});

let board: number[][] = Array.from(
    { length: 6 }, () => Array(7).fill(0)
);

let currentPlayer: string | null = null;

function renderBoard(): string {
    const pieces = ["⚪", "🔴", "🟡"];

    return board
        .map(row => row.map(cell => pieces[cell]).join(" "))
        .join("\n") + "\n1️⃣ 2️⃣ 3️⃣ 4️⃣ 5️⃣ 6️⃣ 7️⃣";
}

function dropPiece(col: number, player: number): boolean {
    if (!Number.isInteger(col) || col < 0 || col > 6)
        return false;

    for (let row = 5; row >= 0; row--) {
        if (board[row]![col] === 0) {
            board[row]![col] = player;
            return true;
        }
    }

    return false;
}

function checkWin(player: number): string | null {
    const directions = [
        { x: 1, y: 0, name: "horizontal" },
        { x: 0, y: 1, name: "vertical" },
        { x: 1, y: 1, name: "diagonal down-right" },
        { x: 1, y: -1, name: "diagonal up-right" }
    ];

    for (let row = 0; row < 6; row++) {
        for (let col = 0; col < 7; col++) {
            if (board[row]![col] !== player) continue;

            for (const { x, y, name } of directions) {
                let count = 1;

                for (let i = 1; i < 4; i++) {
                    const newRow = row + i * y;
                    const newCol = col + i * x;

                    if (newRow < 0 || newRow >= 6 ||
                        newCol < 0 || newCol >= 7)
                        break;

                    if (board[newRow]![newCol] === player) {
                        count++;
                    } else {
                        break;
                    }
                }

                if (count === 4) {
                    return name;
                }
            }
        }
    }

    return null;
}

function botMove(): void {
    const columns = [3, 2, 4, 1, 5, 0, 6];

    function getRow(col: number): number {
        for (let row = 5; row >= 0; row--) {
            if (board[row]![col] === 0) {
                return row;
            }
        }
        return -1;
    }

    function findWinMove(player: number): number | undefined {
        for (const col of columns) {
            const row = getRow(col);
            if (row === -1) continue;

            board[row]![col] = player;
            const win = checkWin(player);
            board[row]![col] = 0;

            if (win) return col;
        }
        return undefined;
    }

    const win = findWinMove(2);
    if (win !== undefined) {
        dropPiece(win, 2);
        return;
    }

    const block = findWinMove(1);
    if (block !== undefined) {
        dropPiece(block, 2);
        return;
    }

    for (const col of columns) {
        const row = getRow(col);
        if (row === -1) continue;

        board[row]![col] = 2;
        const safe = findWinMove(1) === undefined;
        board[row]![col] = 0;

        if (safe) {
            dropPiece(col, 2);
            return;
        }
    }

    const available = columns.filter(col => getRow(col) !== -1);

    if (available.length > 0) {
        const col = available[Math.floor(Math.random() * available.length)]!;
        dropPiece(col, 2);
    }
}
(async () => {
    
    app.event("member_joined_channel", async ({ event, say }) => {
        if (event.channel === process.env.CHANNEL_ID) {
            await say(`Welcome,Monsieur <@${event.user}>!`);
        }
    });

  
    app.command("/connect4", async ({ command, ack, respond }) => {
        await ack();

        const input = command.text.trim();

        if (currentPlayer && currentPlayer !== command.user_id) {
            await respond("Game in Progress.");
            return;
        }

        if (input==="quit") {
            if (!currentPlayer) {
                await respond("No game in progress.");
                return;
            }

            currentPlayer = null;
            await respond("Leaving already, Mr Bond?");
            return;
        }
        if (input === "") {
            board = Array.from(
                { length: 6 }, () => Array(7).fill(0)
            );

            currentPlayer = command.user_id;

            await respond(
                "Welcome, Monsieur, to Connecto Royale!\n" +
                "Use /connect4 1-7 to choose a column.\n" +
                renderBoard()
            );

            return;
        }

        if (!currentPlayer) {
            await respond("Start a game with /connect4 first.");
            return;
        }

        // Player's turn
        if (!dropPiece(Number(input) - 1, 1)) {
            await respond("Really, Mr. Bond? Try another column.");
            return;
        }

        // Check if the player won
        if (checkWin(1)) {
            currentPlayer = null;

            await respond(
                renderBoard() +
                "\nCongratulations, Mr. Bond. You've earned the 00."
            );

            return;
        }

        // Bot's turn
        botMove();

        const result = checkWin(2);

        // Bond-themed victory commentary
        if (result) {
            currentPlayer = null;

            let message = "Better luck next time, Mr. Bond.";

            if (result.startsWith("diagonal"))
                message = "Valiant effort, Mr. Bond. However, you neglected to look diagonally.";

            if (result === "vertical")
                message = "You really should have looked up, Mr. Bond.";

            if (result === "horizontal")
                message = "Four in a row, Mr. Bond. Surely you saw that coming.";

            await respond(renderBoard() + "\n" + message);
            return;
        }

        // Check for a draw
        if (board[0]!.every(cell => cell !== 0)) {
            currentPlayer = null;

            await respond(
                renderBoard() +
                "\nIt appears we have reached a détente."
            );

            return;
        }

        await respond(renderBoard() + "\nYour move, Monsieur.");
    });

    await app.start(Number(process.env.PORT) || 3000);
    app.logger.info("You know my name");
})().catch(console.error);