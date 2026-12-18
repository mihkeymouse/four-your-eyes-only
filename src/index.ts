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

(async () => {
    app.event("member_joined_channel", async ({ event, say }) => {
        if (event.channel === process.env.CHANNEL_ID) {
            await say(`Welcome to the channel, Monsieur <@${event.user}>!`);
        }
    });

    await app.start(process.env.PORT || 3000);
    app.logger.info('You know my name');
})();