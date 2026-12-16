# Final presentation script

Friday 18 December, online, 8 minutes at most. Berke shares the screen and clicks, everyone reads their own part. The deck is *Kasa Final Presentation.pptx* (slides, the film and these lines in the speaker notes); Berke has it.

## Run sheet

| Time | Who | Screen | What happens | Berke clicks |
| --- | --- | --- | --- | --- |
| 0:00 | Berke | Slide 1 | Hello | Right arrow |
| 0:10 | Film | Slide 2 | 61 second film, with sound | Right arrow when it ends |
| 1:15 | Berke | Slide 3 | What Kasa does | Right arrow |
| 1:45 | Berke | Slide 4 | The team | Right arrow, then Alt+Tab to the browser |
| 2:05 | Zehra | Summary | Receipt of the month, language and theme | Click Groceries, dark and back |
| 2:50 | Yusuf | Scan receipt, Ask Kasa | Live receipt, a question with a chart | Upload receipt_market.png, send the question |
| 3:45 | Ömer | House, two windows | Pizza night on Deniz, appears on Ali | Add expense, Pizza night, 450 |
| 4:40 | Mustafa | Inbox, Ask Kasa | Approve, privacy refusal | Approve, then send the Ali question |
| 5:25 | Berke | Slide 10 | How Kasa works | Alt+Tab to PowerPoint, right arrow |
| 6:05 | Berke | Slide 11 | How we built it | Right arrow |
| 6:30 | Berke | Slide 12 | Thank you, questions | Stay |

## Script

### 0:00 Berke, Slide 1

> Hi everyone, we are team Kasa. Let us start with a one minute film.

**Berke does:** Press the right arrow. The film starts by itself.

### 0:10 Film, Slide 2, film

It starts by itself, with sound. Share your whole screen WITH computer sound, or nobody hears the film. If it does not start, click on it.

**Berke does:** When it ends, press the right arrow.

### 1:15 Berke, Slide 3

> Students pay for things in many small pieces, and in a shared flat nobody remembers who owes whom. Kasa brings it into one place. You capture spending from receipts, statements and emails. You ask about it in plain English or Turkish. You split bills with your flatmates. And you plan with budgets.

**Berke does:** Press the right arrow.

### 1:45 Berke, Slide 4

> We are five. I'm Berke, the product owner. Zehra built the frontend, Yusuf the AI agents, Ömer the shared house, and Mustafa the database and the backend. Now each of them will show their part on the live app.

**Berke does:** Press the right arrow (live demo slide), then Alt+Tab to the browser, Summary tab.

### 2:05 Zehra, Browser: Summary (The summary page)

> I'm Zehra, and I built the frontend. This is the summary page. It shows what Deniz spent this month, compared with the same days of last month. Kasa means "till" in Turkish, so every month is printed as a till receipt: one line per category, and each bar of the barcode is a day. Click a line, and you see those expenses. And it works in English and Turkish, in light and dark mode.

**Berke does:** "Click a line": click Groceries on the receipt. "light and dark mode": click your name at the bottom left, the moon, then the sun. Then open the Scan receipt tab.

### 2:50 Yusuf, Browser: Scan receipt, Ask Kasa (A receipt and the chat)

> I'm Yusuf, and I built the AI agents. We upload a photo of a Turkish receipt, and the receipt agent turns it into an expense in a few seconds.  Now the chat. We ask how much Deniz spent by category. You can watch every step: a coordinator passes the question to the report agent, which writes one read-only query, and a second agent checks it before it runs. The model never does the math. The numbers come from the database.

**Berke does:** Choose kasa\backend\tests\fixtures\receipt_market.png and press Read and save. Then open Ask Kasa and send: How much did I spend by category this month? Draw a chart. When the answer is in, open the House tab and put the two windows side by side: Deniz left (Windows + Left), Ali right (Windows + Right).

### 3:45 Ömer, Browser: House, two windows (A shared flat, live)

> I'm Ömer, and I built the shared house part. On the left is Deniz, on the right is Ali, who shares the flat with Deniz, on another browser.  Deniz adds a pizza night, 450 lira, split three ways. Watch Ali's screen: it shows up by itself in a few seconds, and the balances update. The shares always add up to the total, down to the last kuruş, and Kasa works out the fewest payments that settle everyone up.

**Berke does:** "Deniz adds a pizza night": in the left window press Add expense, type Pizza night under What and 450 under Total, press Add shared expense. If it is not on the right within 10 seconds, press F5 there. When Ömer is done, maximise the left window and open the Inbox tab.

### 4:40 Mustafa, Browser: Inbox, Ask Kasa (The inbox and privacy)

> I'm Mustafa, and I worked on the database and the backend. Purchases found in a bank statement or an email wait here, in the inbox, and nothing is saved until Deniz approves it.  Privacy is built in. If we ask the chat for Ali's personal expenses, Kasa refuses. And it is not only the AI saying no: the database itself only returns the signed-in user's rows.

**Berke does:** "until Deniz approves it": press Approve on the first row. "If we ask the chat": in Ask Kasa press New conversation and send: Show me Ali's personal expenses. When Mustafa is done, Alt+Tab to PowerPoint and press the right arrow (How Kasa works).

### 5:25 Berke, Slide 10

> Under the hood it is simple. A Next.js web app talks to a FastAPI backend. Behind it are AI agents built with Google's Agent Development Kit: one coordinator and six specialists. Everything is stored in SQL Server.  Our main rule: the AI decides what to do, but plain code does every calculation, and nothing imported is saved without your approval.

**Berke does:** Press the right arrow.

### 6:05 Berke, Slide 11

> We worked in four sprints from user stories. Every change went through a pull request, checked by about eight hundred automated tests. And since this is an AI course: coding agents helped us write Kasa, following the rules in our AGENTS.md file.

**Berke does:** Press the right arrow.

### 6:30 Berke, Slide 12

> That is Kasa. Thank you, we are happy to take your questions.

**Berke does:** Stay on this slide for the questions. Who answers what is on the hidden slide 15.

## Before we go live (screen sharing off)

1. Run kasa-baslat.ps1. Wait for "Hazir".
2. In backend: python -m scripts.seed_demo --user demo --reset --lang en. Scan Deniz's QR in Google Authenticator. For Ali: "+", Enter a setup key, Ali's 2FA key. Show the output to nobody.
3. Window A (Edge): sign in as Deniz, choose EN and the light theme. Tabs in order: Summary, Scan receipt, Ask Kasa, House, Inbox.
4. Window B (Chrome or Edge InPrivate): sign in as Ali, EN, House page, scrolled so Settle up and Shared expenses show together.
5. Warm up: in Ask Kasa send Hello and wait for the answer, then press New conversation.
6. Open this deck, start the slide show on slide 1.
7. In the meeting: share the whole screen, with computer sound on. Turn notifications off (Focus).
8. Send the deck to one teammate. If Berke drops out, they share it.

## If something breaks

- **Answer takes over 20 seconds** The speaker keeps going, Berke moves on and shows the answer at the end.
- **The chat does not answer** Say: "The model server is not answering right now, the film showed the same flow." The rest works without AI.
- **Bill does not appear for Ali** F5 in the right window.
- **Asks to sign in** Stop sharing, sign in, share again.
- **Live app breaks** In the slide show type 6, 7, 8 or 9 and Enter: backup slide with the same screen.

## Likely questions, and who answers

- **Why not let the model do the math? (Yusuf)** Models make small arithmetic mistakes. Our tools compute every amount in whole kuruş, so shares always add up to the total.
- **How do you keep users' data apart? (Mustafa)** Every service filters by the signed-in user, and SQL Server's row-level security filters again in the database.
- **What if the model makes up a number? (Berke)** An answer that names an amount no tool returned is thrown away, and the model has to use a tool.
- **How does the live update work? (Ömer)** The open house page asks for the balances every four seconds and reloads when they change.
- **How did you use AI to build it? (Berke)** Coding agents worked from issues with ready prompts and the rules in AGENTS.md. We reviewed every PR, and CI ran the tests.
- **Is it deployed? (Mustafa)** It runs on SQL Server on our laptop today. Cloud Run scripts are ready, Azure SQL is the next issue.
- **Is it accessible? (Zehra)** Visible keyboard focus, text contrast of at least 4.5 to 1, and chat charts can be shown as a table.
