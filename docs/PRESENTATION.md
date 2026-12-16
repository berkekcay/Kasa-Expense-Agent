# Final sunumu: Cuma 18 Aralık, online, en fazla 8 dakika

Herkes kendi kısmını konuşuyor, uygulama Berke'nin laptopunda çalışıyor ve ekranı Berke paylaşıyor.
Konuşan kişi anlatırken Berke tıklıyor. Aşağıda her bölüm için ekran, Berke'nin yapacakları ve
söylenecek İngilizce metin var. Metinler sakin bir okumayla 7 dakika 40 saniye tutuyor, 20 saniye pay kalıyor.

Slaytlar: [presentation/slides.html](presentation/slides.html) (tarayıcıda aç, F11, ok tuşları).
Aynı slaytların PNG'leri de aynı klasörde. Tanıtım filmi Berke'nin laptopunda.

## Akış

| Zaman | Kim | Ekranda | Ne oluyor |
| --- | --- | --- | --- |
| 0:00 | Berke | Filmin ilk karesi | Kısa selam |
| 0:10 | (film) | Tanıtım filmi | 61 saniye, sesli |
| 1:15 | Berke | Slayt 1, ekip | Problem, ekip, roller |
| 1:55 | Zehra | Summary | Ayın fişi, karşılaştırma, bütçeler, dil ve tema |
| 2:50 | Yusuf | Scan receipt, sonra Ask Kasa | Canlı fiş okuma, grafikli soru |
| 3:50 | Ömer | House, iki pencere yan yana | Deniz fatura ekliyor, Ali'nin ekranında beliriyor |
| 4:50 | Mustafa | Inbox, sonra Ask Kasa | Onay, gizlilik reddi, row-level security |
| 5:40 | Berke | Slayt 2, mimari | Parçalar ve koddaki kurallar |
| 6:45 | Berke | Slayt 3, süreç | Sprintler, testler, coding agent'lar |
| 7:25 | Berke | Slayt 3 | Kapanış, sorulara geçiş |

## Sunumdan önce (ekran paylaşımı kapalıyken)

1. **Uygulamayı aç:** `kasa-baslat.ps1`. Üç pencere küçültülmüş açılır, en sonda "Hazir" yazar.
2. **Veriyi kur:** `backend` klasöründe
   `python -m scripts.seed_demo --user demo --reset --lang en`. Üç giriş basar: Deniz (`demo`),
   Ali ve Ayşe. Deniz için QR'ı Google Authenticator ile okut. Ali için uygulamada "+",
   "Enter a setup key" deyip Ali'nin satırındaki 2FA anahtarını yaz. Çıktıyı kimseye gösterme.
3. **Pencere A (Edge):** Deniz olarak giriş yap. Sol alttaki isme tıkla, **EN** ve açık tema seç.
   Sekmeler bu sırayla: slaytlar, Summary, Scan receipt, Ask Kasa, House, Inbox.
4. **Pencere B (Chrome ya da Edge InPrivate):** Ali olarak giriş yap, **EN** seç, House sayfasını
   aç ve Settle up ile Shared expenses başlığı birlikte görünecek kadar aşağı kaydır.
5. **Isıt:** Ask Kasa'da `Hello` yazıp gönder, cevabı bekle (açılıştan sonraki ilk soru 20 saniye
   kadar sürebiliyor, sonrakiler birkaç saniye). Sonra **New conversation** ile temizle.
6. **Film:** `kasa-tanitim\out\kasa-tanitim.mp4` dosyasını aç, ilk karede durdur.
7. **Toplantı:** tüm ekranı paylaş ve **bilgisayar sesini paylaş** seçeneğini aç, yoksa filmin
   sesi gitmez. Bildirimleri kapat (Windows: Odak modu).
8. **Yedek:** filmi ekipten birine de gönderin. Berke'nin bağlantısı koparsa o paylaşır.

Bir prova yapın ve süre tutun. 8 dakikayı geçen kısım varsa önce Berke'nin metninden kısaltın.

## Senaryo

### 0:00 Berke, açılış

**Ekran:** filmin ilk karesi.

> Hi everyone, we are team Kasa. Kasa is an AI money assistant for students and the flats they
> share. Let us start with a one minute film.

**Berke yapar:** filmi tam ekran oynatır. Film bitince slaytlar sekmesine geçer (slayt 1).

### 1:15 Berke, problem ve ekip

**Ekran:** slayt 1, ekip.

> Students pay for things in many small pieces: receipts, card statements, delivery emails, and
> a group chat where flatmates try to work out who owes whom. Kasa puts all of that in one place,
> and you can ask about it in plain English or Turkish.
>
> Five of us built it. I'm Berke, the product owner. I worked on the architecture, the backend and
> the frontend. Now each of my teammates will show the part they own, live, on the real app.

**Berke yapar:** son cümlede Summary sekmesine geçer.

### 1:55 Zehra, özet sayfası

**Ekran:** Summary.

> I'm Zehra, and I worked on the frontend. This is the summary page of Deniz, our demo student.
> At the top is what Deniz spent this month, compared with the same days of last month, so the
> comparison is fair.
>
> Kasa means "till" in Turkish, so every month is printed as a till receipt. Each line is a
> category, and each bar of the barcode is one day. A thick bar is an expensive day.
>
> Below are the budgets. Entertainment is already at 84 percent, so it is marked as close to the
> limit. Click Groceries on the receipt, and the expense list opens with that filter set.
>
> It all works in English and Turkish, in light and dark mode.

**Berke yapar:** "Below are the budgets" denince aşağı kaydırır. "Click Groceries" denince
fişteki Groceries satırına tıklar. Son cümlede sol alttaki isme tıklar, ay simgesiyle koyu temaya
geçer, iki saniye sonra güneşle geri döner. Sonra Scan receipt sekmesine geçer.

### 2:50 Yusuf, fiş ve sohbet

**Ekran:** Scan receipt.

> I'm Yusuf. I built the receipt, budget and report agents. Here we upload a photo of a Turkish
> till receipt. The receipt agent reads the store, the date, every line and the total, and saves
> it as an expense, printed as a receipt so you can check it at a glance.

**Berke yapar:** dosya seçicide `kasa\backend\tests\fixtures\receipt_market.png` dosyasını seçer
ve **Read and save**'e basar. Sonuç 5 ila 10 saniyede gelir. Sonra Ask Kasa sekmesine geçer ve
şunu yazıp gönderir: `How much did I spend by category this month? Draw a chart.`

> Now the chat. You can see every step while Kasa works on the answer. A coordinator agent reads
> the question and hands it to the report agent. The report agent writes one read-only SQL query
> over Deniz's own data, and a second agent, the checker, reviews that query before it runs. The
> model never adds up numbers itself. Every amount in this answer comes from the database.

**Berke yapar:** cevap gelince Yusuf durur. Berke House sekmesine geçer, pencere A'yı ekranın
soluna (Windows + Sol ok), pencere B'yi sağına (Windows + Sağ ok) yerleştirir.

### 3:50 Ömer, ortak ev, canlı

**Ekran:** solda Deniz, sağda Ali, ikisi de House sayfasında.

> I'm Ömer, and I built the house agent: splitting bills, balances and settling up. On the left
> is Deniz. On the right is Ali, who shares the flat with Deniz, signed in on another browser.
>
> A bill can be split equally, by percent, by exact amounts or item by item, and the shares
> always add up to the total, down to the last kuruş.
>
> Now Deniz adds a pizza night, 450 lira, split equally between the three flatmates. Watch Ali's
> screen. Without a refresh, the bill shows up within a few seconds, and Ali now owes Deniz 150
> lira more.
>
> Under Settle up, Kasa finds the fewest transfers that clear every debt. Here that is two
> payments, instead of everyone paying everyone.

**Berke yapar:** "Now Deniz adds" denince soldaki pencerede **Add expense**'e basar, What alanına
`Pizza night`, Total alanına `450` yazar, **Add shared expense**'e basar. Fatura sağda birkaç
saniyede belirir, 10 saniyede gelmezse sağ pencerede F5'e basar. Ömer bitirince pencere A'yı
büyütür ve Inbox sekmesine geçer.

### 4:50 Mustafa, gelen kutusu ve gizlilik

**Ekran:** Inbox.

> I'm Mustafa. I worked on the database and the backend. When Deniz uploads a bank statement or
> a shopping email, the purchases do not go straight into the books. They wait here, in the
> inbox, and nothing is saved until Deniz approves it.
>
> Privacy matters too. Let's ask the chat for Ali's personal expenses.
>
> Kasa refuses, because it can only see Deniz's own data and the shared bills of Deniz's flat.
> And this is not only a rule in a prompt. The data lives in SQL Server with row-level security,
> so the database itself returns only the signed-in user's rows.

**Berke yapar:** "nothing is saved until Deniz approves it" denince ilk satırda **Approve**'a
basar. "Let's ask the chat" denince Ask Kasa'da **New conversation**'a basar ve şunu gönderir:
`Show me Ali's personal expenses.` Cevap birkaç saniyede gelir. Mustafa bitirince slaytlar
sekmesine geçip slayt 2'yi açar.

### 5:40 Berke, mimari

**Ekran:** slayt 2, How Kasa works.

> Here is how it fits together. The Next.js web app talks to a FastAPI backend through one
> encrypted channel. The backend does all money math in plain Python, in whole kuruş, and stores
> everything in SQL Server.
>
> The AI part uses Google's Agent Development Kit: one coordinator and six specialist agents, each
> with a short list of tools. The model picks the tool, and the code does the math.
>
> The important rules are checked in code, not only written in prompts. For example, no answer
> may name an amount that did not come from a tool. We added that guard after we caught a model
> inventing ten expenses in a test.
>
> In this demo the agents run on an open-weight model on a server we can reach, and the same code
> runs on Google Gemini.

**Berke yapar:** son cümlede slayt 3'e geçer.

### 6:45 Berke, nasıl çalıştık

**Ekran:** slayt 3, How we built it.

> We worked in four two-week sprints, from user stories. Today 38 of our 53 stories are done.
> The main branch is protected, so every change needs a pull request and green CI, which runs
> about 800 tests on every change. This course is about AI-augmented engineering, so we wrote an
> AGENTS.md file with the rules every coding agent has to follow, and each issue comes with a
> ready prompt for one. The tests catch the agents' mistakes before they reach main.

### 7:25 Berke, kapanış

> Next, we want to move the database to Azure SQL and add a button to delete all your data.
> That is Kasa. Thank you, and we are happy to take your questions.

## Bir şey ters giderse

- **Cevap 20 saniyeyi geçiyor:** konuşan kişi metnine devam eder, Berke beklemeden sonraki
  bölüme geçer, cevap gelince sonda gösterilir.
- **Sohbet hiç cevap vermiyor:** "The model server is not answering right now, the film showed
  the same flow" deyin ve devam edin. Yapay zekasız kısımlar (özet, ev, gelen kutusu, slaytlar)
  etkilenmez.
- **Ali'nin ekranında fatura görünmüyor:** sağ pencerede F5.
- **Giriş istiyor:** oturum düşmüş. Ekran paylaşımını durdurun, giriş yapın, devam edin.
- **Berke'nin bağlantısı koptu:** filmi elinde olan kişi paylaşır, sırası gelen konuşmacı
  kendi kısmını filmin ilgili sahnesi üzerinden anlatır.

## Olası sorular ve kim cevaplar

- **Why not let the model do the math? (Yusuf)** Models make small arithmetic mistakes. Our tools
  compute every amount in whole kuruş, so the shares of a bill always add up to the total.
- **How do you keep users' data apart? (Mustafa)** Every service filters by the signed-in user,
  and SQL Server's row-level security filters again inside the database. The chat can only run
  one read-only query over views of the user's own data.
- **What if the model makes up a number? (Berke)** If an answer names an amount that no tool
  returned, it is thrown away before it is stored, and the model has to use a tool.
- **How does the live update work? (Ömer)** While the house page is on screen, it asks for the
  balances every four seconds and reloads when they change. WebSockets would be faster, but on
  Cloud Run they need a shared channel between servers, which is too much for a flat of four.
- **How did you use AI to build it? (Berke)** Coding agents wrote much of the code from issues
  with ready prompts and the rules in AGENTS.md. We reviewed every pull request, and CI ran the
  tests before anything was merged.
- **Is it deployed? (Mustafa)** Today it runs on SQL Server on our laptop. The deploy scripts for
  Cloud Run are ready, and moving the database to Azure SQL is our next issue.
- **Is it accessible? (Zehra)** Every button and link has a visible keyboard focus, text contrast
  is at least 4.5 to 1, and every chart in the chat can also be shown as a table.
