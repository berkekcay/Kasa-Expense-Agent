# Kasa mimarisi

Kasa, Google ADK ajanları olan bir FastAPI backend ile bir Next.js frontend'den oluşuyor. Ne
yapılacağına LLM karar veriyor, para hesaplarının hepsini düz Python yapıyor. Tutarlar float
olarak değil, tam sayı alt birim (kuruş) olarak saklanıyor.

Bu belgenin ilk kısmı, product owner'ın (ya da ekipten herhangi birinin) beş dakikada
anlatabileceği bir genel bakış. [Modüller](#modüller) bölümünden başlayan ikinci kısım ise
dört özellik track'i (HOUSE, MONEY, INGEST, REPORT) için ayrıntılı harita.

## Beş dakikada genel bakış

### Dakika dakika ne anlatılır

1. **Problem (30 sn).** Öğrenciler küçük harcamaların takibini kaybediyor. Ortak evde de kimin
   kime borçlu olduğunu kimse bilmiyor. Excel tabloları bir süre sonra bırakılıyor.
2. **Kasa ne yapıyor (60 sn).** Harcamayı fotoğrafla, sohbetle, elle ya da banka ekstresinden
   veya Gmail'den ekliyorsun. Kasa ev faturalarını bölüyor, kimin kime ödeyeceğini söylüyor,
   bütçeleri ve abonelikleri takip ediyor, soruları Türkçe ya da İngilizce olarak grafikle
   cevaplıyor.
3. **Sistem (90 sn).** Aşağıdaki sistem diyagramını sırayla anlat: tarayıcı, Next.js, FastAPI,
   koordinatör ve uzman ajanlar, service katmanı, veritabanı, dış servisler.
4. **Uçtan uca bir istek (90 sn).** İki sequence diyagramından birini adım adım anlat.
5. **Neden güvenli (60 sn).** Aşağıdaki kararlar ve güvenlik modeli: LLM hiçbir zaman para
   hesabı yapmıyor, sohbet sadece senin satırlarını okuyabiliyor, e-postalar senin onayın
   olmadan harcamaya dönüşmüyor.

### Sistem diyagramı

```mermaid
flowchart TB
    user["Öğrenci, tarayıcıdan ya da telefondan"]

    subgraph web["frontend: Next.js"]
        pages["Sayfalar: dashboard, harcamalar, fiş, içe aktarma, gelen kutusu, ev, bütçeler, abonelikler, sohbet, ayarlar"]
    end

    subgraph api["backend: FastAPI"]
        rest["REST router'ları (app/api)"]
        subgraph agents["Google ADK ajanları (app/agents)"]
            coord["Koordinatör"]
            receipt["Fiş ajanı"]
            house["Ev ajanı"]
            report["Rapor ajanı"]
            budget["Bütçe ajanı"]
            inbox["Gelen kutusu ajanı"]
            file["Dosya ajanı (Excel, CSV)"]
            checker["Kontrol ajanı"]
            parsers["E-posta ve ekstre ayrıştırıcıları"]
        end
        tools["Tool'lar (app/agents/tools)"]
        services["Service'ler (app/services): para hesabı, bölüşüm, döviz, bütçe, korumalı SQL"]
        dblayer["Modeller, session'lar, Alembic migration'ları"]
    end

    subgraph storage["Veritabanı"]
        sqlite[("SQLite, şu an (geliştirme, test, demo)")]
        mssql[("Azure SQL, planlanan (row-level security ile)")]
    end

    subgraph outside["Dış servisler"]
        gemini["Gemini API, geliştirmede Ollama"]
        gmail["Gmail ve Google Calendar"]
        tcmb["TCMB döviz kurları"]
        firebase["Firebase Auth"]
    end

    user --> pages
    pages -->|"HTTPS üzerinden JSON, Firebase token ya da X-User-Id"| rest
    rest -->|"POST /chat"| coord
    rest -->|"POST /receipts"| receipt
    rest -->|"geri kalan her şey"| services
    coord --> receipt & house & report & budget & inbox & file
    report -->|"run_report sorar"| checker
    receipt & house & report & budget & inbox & file & parsers --> tools
    tools --> services
    services -->|"Gmail senkronu, PDF içe aktarma"| parsers
    services --> dblayer
    dblayer --> sqlite
    dblayer --> mssql
    agents -.-> gemini
    services -.-> gmail
    services -.-> tcmb
    pages -.-> firebase
    rest -.->|"token doğrulama"| firebase
```

Tek cümleyle: Next.js uygulaması bir FastAPI backend'i çağırıyor, orada koordinatör ajan her
sohbet mesajını altı uzman ajandan birine veriyor, bu ajanların tool'ları da para hesabının
hepsini yapan ve veritabanı, Google ve TCMB ile konuşan düz Python service'lerini çağırıyor.

### Fiş fotoğrafından kaydedilen harcamaya

```mermaid
sequenceDiagram
    autonumber
    actor U as Kullanıcı
    participant W as Fiş sayfası (Next.js)
    participant A as POST /receipts (FastAPI)
    participant R as Fiş ajanı (ADK runner)
    participant G as Gemini görsel modeli
    participant T as save_expense tool
    participant S as Expense service
    participant D as Veritabanı
    U->>W: Fotoğraf seçer, Read and save düğmesine basar
    W->>A: Görsel, Firebase token ya da X-User-Id ile
    A->>A: Görselin türünü ve boyutunu kontrol eder, kullanıcıyı bulur
    A->>R: run_agent receipt, metin parçası ve görsel parçası
    R->>G: Guardrail'li talimatlar ve görsel
    G-->>R: save_expense çağrısı (satıcı, tarih, toplam, satırlar)
    R->>T: save_expense, user id tool_context'ten alınır
    T->>S: add_expense
    S->>S: build_expense tutarları tam sayı kuruşa çevirir ve kategori seçer
    S->>D: finalize_expense gerekirse TCMB kurunu okur, bütçeleri de okur
    S->>D: Harcamayı ve satırlarını ekler, commit
    S-->>T: Kaydedilen harcama ve uyarılar (döviz notu, bütçe uyarısı)
    T-->>R: status saved, expense id, uyarılar
    R->>G: Tool sonucu
    G-->>R: Kullanıcı için kısa cevap
    A-->>W: 201, harcama, uyarılar ve ajanın mesajı
    W-->>U: Kaydedildi, satırlar ve varsa uyarılar
```

Model sadece fotoğrafı okuyor ve tool'un argümanlarını dolduruyor. Doğrulama, kur çevirme,
bütçe kontrolü ve kaydetme düz Python'da. İşlemi yapan kullanıcı hiçbir zaman modelden
gelmiyor.

### Sohbet sorusundan korumalı SQL'e ve grafiğe

```mermaid
sequenceDiagram
    autonumber
    actor U as Kullanıcı
    participant W as Sohbet sayfası (Next.js)
    participant A as POST /chat (FastAPI)
    participant C as Koordinatör
    participant RA as Rapor ajanı
    participant RT as run_report tool
    participant GD as Statik SQL koruması
    participant CK as Kontrol ajanı
    participant D as Veritabanı
    U->>W: Bu ay kategoriye göre ne kadar harcadım? Grafik çiz
    W->>A: Mesaj ve sohbet session id
    A->>C: Bu kullanıcı için run_agent chat
    C->>RA: transfer_to_agent report_agent
    RA->>RT: my_spending üzerinde tek SELECT, grafik türü bar
    RT->>GD: sqlglot ile ayrıştırır
    GD-->>RT: Tek düz SELECT, sadece izinli sanal tablolar, satır limiti eklenmiş
    RT->>CK: SQL ve yanında soru
    alt kontrol ajanı bir hata bulursa
        CK-->>RT: revise, gerekçesiyle
        RT-->>RA: status revise ve gerekçe
        RA->>RT: Düzeltilmiş SQL, yeniden kontrol (en fazla 2 düzeltme)
    else SQL soruyla uyuşuyorsa
        CK-->>RT: approve
    end
    RT->>D: Sanal tablolar o anki user id'ye bağlı CTE olarak eklenir
    D-->>RT: Kuruş cinsinden satırlar (Azure SQL'e geçince RLS bir kez daha süzecek)
    RT-->>RA: TL cinsinden satırlar ve grafik tanımı
    RA-->>A: Tool'un sayılarını aktaran bir ile üç cümle
    A-->>W: Metin, grafik tanımı, cevap veren ajanın adı
    W-->>U: Cevap ve bir bar grafik (ECharts)
```

### Temel kararlar

Sistemi şekillendiren seçimlerin kısa kayıtları. Her biri neye karar verdiğimizi, nedenini ve
bedelini yazıyor.

- **ADR-1 Bir koordinatör ve uzman ajanlar.** Bütün tool'ları olan tek bir ajan yanlış tool
  seçiyordu, talimatları da uzun ve karışıktı. Koordinatör sadece yönlendiriyor. Her uzmanın
  (fiş, ev, rapor, bütçe, gelen kutusu) kısa bir prompt'u ve birkaç tool'u var. Her track bir
  ajanın sahibi. Bedeli: her mesajda fazladan bir model çağrısı yapılıyor ve yönlendirme yanlış
  olabiliyor (Ollama'da 6 yönlendirme eval'inden 5'i geçti).
- **ADR-2 Para hesabını tool'lar yapıyor, tam sayı alt birimle.** Modeller aritmetikte ve
  yuvarlamada hata yapıyor, float da 0.10'u tam tutamıyor. Tutarlar kuruş cinsinden tam sayı
  (BIGINT). Bölüşümde en büyük kalan yöntemini kullanıyoruz, bu yüzden paylar her zaman toplamı
  veriyor. Kur çevirmede tek bir yuvarlama var ve yarımlar çift sayıya yuvarlanıyor, yani half
  to even (`services/money.py`, `splits.py`, `fx.py`). Prompt'lar modelin tutar hesaplamasını
  yasaklıyor. Bedeli: her yeni para özelliği bir tool gerektiriyor.
- **ADR-3 Sohbet salt okunur, kullanıcıya özel SQL ve bir kontrol ajanı kullanıyor.** Serbest
  metinli sorular esnek sorgu istiyor, ama model hiçbir zaman yazma yapmamalı ya da başka
  kullanıcıların satırlarını görmemeli. sqlglot, altı sanal tablo (relation) üzerinde tek bir
  düz SELECT'e izin veriyor (`my_spending`, `my_expenses`, `my_expense_items`,
  `my_house_shares`, `my_budgets`, `my_subscriptions`). Bunlar bağlı user id'ye göre süzülen
  CTE'ler olarak sorguya ekleniyor ve bir satır limiti var. İkinci bir ajan SQL'i soruyla
  karşılaştırıyor ve geri gönderebiliyor. Bedeli: ek gecikme. Kontrol ajanı zaman aşımına
  uğrarsa sorgu sadece statik korumayla çalışıyor (fail open).
- **ADR-4 E-postalar ve ekstreler sadece gelen kutusu kaydı oluşturuyor.** E-posta metni
  güvenilmez, ayrıştırma da yanlış olabilir. Ayrıştırıcılar sadece aday gönderebiliyor. Her
  adayı bir insan onaylıyor, e-postadaki hiçbir şey onay veremiyor. Bedeli: kullanıcı için bir
  adım fazla.
- **ADR-5 Alembic migration'ları ve row-level security.** Şema şu an geliştirme, test ve demo
  için SQLite'ta çalışıyor. İleride production'ı Azure SQL'e (SQL Server) taşıyacağız, şemanın
  orada da çalışması gerekiyor. Şemanın tek kaynağı Alembic, modellerle migration'ların uyumunu
  bir test kontrol ediyor. Migration'lar SQL Server için, her session'ın ayarladığı
  `SESSION_CONTEXT('user_id')` değerine göre süzen bir RLS policy'si oluşturuyor. Orada
  uygulama, şemayı değiştiremeyen bir kullanıcıyla bağlanacak. Bedeli: RLS sadece SQL
  Server'da var ve henüz bir Azure SQL veritabanı olmadığı için gerçek bir sunucuda hiç
  çalışmadı (bkz. [Veritabanı: şimdi SQLite, sonra Azure SQL](#veritabanı-şimdi-sqlite-sonra-azure-sql)).
- **ADR-6 Üründe Gemini, geliştirmede Ollama.** Gemini hızlı ve ücretsiz bir kotası var. Ekibin
  Ollama sunucusu sayesinde key ya da kota olmadan geliştirme yapıp eval çalıştırabiliyoruz.
  `LLM_PROVIDER` ikisi arasında ADK üzerinden geçiş yapıyor (`Gemini` ya da `LiteLlm`).
  Varsayılan model `gemini-3.5-flash-lite`, çünkü yeni key'ler 2.5 modellerini kullanamıyor ve
  en cömert ücretsiz kota flash-lite'ta. Bedeli: canlı akışlar şimdilik sadece Ollama'da
  doğrulandı.
- **ADR-7 Sohbette dosya analizi kod çalıştırmadan, sorgu araçlarıyla.** Kullanıcı sohbete
  Excel ya da CSV ekleyebiliyor. Dosya bir kez okunup sadece o kullanıcı için iki saat bellekte
  tutuluyor (`services/sheets.py`), veritabanına yazılmıyor. Dosya ajanı dosyayı dört araçla
  görüyor: `describe_file` (kolonlar, tipler, örnekler), `read_rows` (sayfa sayfa), `query_file`
  (tablo adı `data` olan tek bir SELECT, istenirse grafik) ve `prepare_expense_import`.
  `query_file` dosyayı geçici bir bellek içi SQLite'a yüklüyor ve bir authorizer ile sadece o
  tabloyu okumaya izin veriyor. Model kod çalıştırmıyor. `prepare_expense_import` hiçbir şey
  kaydetmiyor, sadece bir önizleme ve taslak döndürüyor. Kullanıcı sohbetteki karttan onaylayınca
  satırlar gelen kutusuna düşüyor, yani ADR-4 burada da geçerli. Bedeli: dosyalar tek instance'ın
  belleğinde, birden fazla instance'ta paylaşılan bir depo gerekecek.
- **ADR-8 Sohbet akışla (streaming) çalışıyor ve yaptığını gösteriyor.** Yerel modelde bir cevap
  30 saniyeyi bulabiliyor, boş bir "düşünüyor" yazısı güven vermiyor. `POST /chat/stream`
  satır satır JSON gönderiyor: hangi ajan devraldı, hangi tool çalıştı ve bitti, en sonda da
  cevap. Ajanların kaydettiği her şey cevabın altında bir kart olarak çıkıyor (harcama
  kaydedildi, geri al; dosyadan aktarım hazır, onayla). Prompt'lar bölümlere ayrıldı
  (`<data_safety>`, `<accuracy>`, `<tools>`, `<language>`, `<formatting>`), bir tur en fazla
  24 model çağrısı yapabiliyor, böylece döngüye giren bir model kendiliğinden duruyor.
- **ADR-9 Sohbet geçmişi veritabanında, ajan oturumu bellekte.** Kullanıcı eski sohbetlerini
  açabilmeli. Mesajlar, grafikler ve kartlar `chat_conversations` ve `chat_messages`
  tablolarında (migration `0004`, SQL Server'da sahip RLS'si). ADK oturumu hâlâ bellekte; sunucu
  yeniden başlayıp oturum kaybolursa, o sohbete yazılan ilk mesajın önüne son 10 mesaj
  `<earlier_conversation>` olarak eklenir. Bedeli: model eski turların tool sonuçlarını görmez,
  sadece metinlerini görür.
- **ADR-10 Arayüz iki dilli, her özellik kendi metinlerini tutuyor.** Türkçe ve İngilizce
  metinler her özelliğin yanındaki `messages.ts` dosyasında, `defineMessages` Türkçe'de eksik
  anahtarı derleme hatası yapıyor. Seçilen dil localStorage'da, ilk boyamadan önce
  `<html lang>` ayarlanıyor. Sohbet dili mesajın dilinden, belli değilse arayüzün dilinden
  seçiliyor. Bedeli: sunucu her zaman İngilizce render ediyor, Türkçe kullanıcıda ilk yüklemede
  çok kısa bir an İngilizce görünebiliyor.
- **ADR-11 Kendi hesap sistemimiz, 2FA zorunlu.** Firebase Auth TOTP için Identity Platform'a
  yükseltme istiyor ve proje açılmadan lokalde test edilemiyordu. Kendi sistemimiz standart
  kütüphaneyle (scrypt, HMAC-SHA1 TOTP) yazıldı, uçtan uca test ediliyor ve Azure SQL'de RLS ile
  çalışıyor. Bedeli: şifre güvenliği bizim sorumluluğumuzda, e-posta doğrulaması ve şifre
  sıfırlama henüz yok.
- **ADR-12 Davet linkiyle eve katılma.** Gerçek hesapların id'leri rastgele, kimse ev arkadaşının
  id'sini bilemez. Bir üye 7 gün geçerli, en fazla 10 kullanımlık bir link oluşturuyor. Link
  sahibi henüz üye olmadığı için önizleme ve katılma sistem oturumunda çalışıyor. SQL Server'da
  `fn_member_write` bu yüzden sistem oturumuna da izin veriyor; kodu servis doğruluyor.

- **ADR-13 Kaydedilen raporlar LLM'siz yeniden çalışıyor.** Rapor ajanının onaylanmış SQL'i
  cevapla birlikte sunucuda saklanıyor, kullanıcı mesaj id'siyle kaydediyor (tarayıcı SQL
  göndermiyor). Her çalıştırma `reports.run_report_query`'den geçiyor: aynı statik koruma,
  aynı kullanıcıya özel tablolar, ama kontrol ajanı yok (SQL kaydedilirken onaylanmıştı).
  Toplamları model değil araç veriyor (`column_totals`), çünkü lokal model satırları kendi
  toplayıp yanlış sayı söyleyebiliyordu. Bedeli: SQL'de yazılı ay ("2026-10") sabit kalıyor.
- **ADR-14 E-posta Google Cloud olmadan: IMAP ve uygulama şifresi.** Gmail API bir OAuth client
  ve onay ekranı istiyor, öğrenci ekibinde yok. IMAP her posta sağlayıcısında var ve Gmail iki
  adımlı doğrulamayla "uygulama şifresi" veriyor. Kasa klasörü salt okunur açıyor (EXAMINE,
  BODY.PEEK), sadece 993 portuna ve genel internetteki sunuculara bağlanıyor (kullanıcının
  yazdığı adres yerel ağa yönlendirilemiyor), şifreyi Fernet ile şifreli saklıyor. Okuma ve
  kayıt Gmail API yoluyla aynı: e-posta ayrıştırma ajanı, sonra onay bekleyen gelen kutusu.
  `.eml` yükleme de aynı yoldan geçiyor. Bedeli: push yok, kullanıcı "kontrol et" diyor.
- **ADR-15 Her runner'da döngü koruması.** Küçük modeller aynı aracı aynı argümanlarla tekrar
  tekrar çağırabiliyor ya da hata veren bir aracı bırakmıyor; her çağrı bir model turu ve sonunda
  cevap zaman aşımına düşüyor. Bir ADK plugin'i (`app/agents/guard.py`) tur başına sayıyor:
  aynı çağrının dördüncüsü ve üç kez hata veren bir araç çalışmıyor, modele "elindeki sonucu
  kullan ya da kullanıcıya açıkla" notu dönüyor. Beklenmeyen bir araç hatası da cevabı
  düşürmüyor, modele hata sonucu olarak gidiyor. Fikir Berke'nin iş yerindeki bir ajan
  sisteminden; kod bizim.
- **ADR-16 HTTPS'in üstüne şifreli API kanalı.** Tarayıcı ilk çağrıda ECDH P-256 ile sunucuyla
  bir anahtar üretiyor (HKDF-SHA256, AES-256-GCM, iki taraf da geçici anahtar kullanıyor).
  Sonra bütün çağrılar tek bir `POST /secure/tunnel` adresine şifreli zarf olarak gidiyor:
  gerçek adres, `Authorization` ve gövde içeride. Bir ASGI middleware'i (`app/secure_channel.py`)
  zarfı açıp isteği normal route'lara veriyor, cevabı çerçeve çerçeve şifreliyor (büyükse önce
  gzip; sohbet akışı parça parça). Sıra numarası tekrar göndermeyi, istek numarasına bağlı
  cevap şifresi cevap takasını engelliyor. Ne kazandırıyor: ağ sekmesi, proxy ve erişim logları
  içeriği göremiyor. Ne kazandırmıyor: kullanıcının kendi tarayıcısına karşı gizlilik, HTTPS'in
  yerine geçmek. Kanallar bellekte; sunucu yeniden başlarsa 412 ile yeniden anahtar alınıyor.
  `API_ENCRYPTION=off` ile tamamen kapanıyor.
- **ADR-17 Sohbette kaynağı olmayan tutar yok.** "Her tutar bir araçtan gelir" kuralı prompt'ta
  yazıyor, ama küçük bir model bazen aracı çağırmadan inandırıcı bir harcama listesi
  uydurabiliyor. `app/agents/grounding.py` bunu kodda kontrol ediyor: bu turda hiçbir veri aracı
  çalışmadıysa cevaptaki her para tutarı konuşmada zaten geçmiş olmalı (kullanıcı yazmıştır ya da
  daha önce bir araç döndürmüştür). Geçmiyorsa cevap kaydedilmeden atılıyor ve modele bir şans
  daha veriliyor; o da uydurmaysa kullanıcı tutarsız, dürüst bir cümle görüyor. Sınırı: bir araç
  çalıştıysa cevaptaki toplamlar ayrıca denetlenmiyor.
- **ADR-18 Ev sayfası kendini yeniliyor, push yok.** Bir ev arkadaşı fatura ya da ödeme
  girince açık olan ev sayfası bunu yenilemeden gösteriyor. Sayfa ekrandayken dört saniyede bir
  sadece bakiyeleri soruyor (`usePolling`); her fatura ve ödeme bakiyeyi oynattığı için bu tek
  küçük istek, gerisini yeniden yüklemeye değer mi sorusuna yetiyor. WebSocket daha hızlı olurdu
  ama Cloud Run'da birden çok sunucu arasında ortak bir kanal isterdi; üç dört kişilik bir ev için
  değmez. Bedeli: en fazla dört saniye gecikme, bakiyeyi hiç değiştirmeyen bir kayıt görünmüyor.

### Güvenlik modeli

| Katman | Onu ne koruyor | Nerede |
| --- | --- | --- |
| Kim çağırıyor | Kasa oturum token'ı (şifre ya da Google, ardından zorunlu TOTP). Dev modunda oturum yoksa `X-User-Id` header'ı, bu production'da (`AUTH_MODE=accounts`) kapalı. | `app/auth.py`, `app/services/accounts.py` |
| Neye erişebiliyor | Her service `user_id` alıyor ve ona göre süzüyor. Evler üye olmayanlara 404 dönüyor, böylece id'ler yoklanamıyor. | `app/services/*` |
| Veritabanı ne döndürüyor | Şu an SQLite'ta service katmanındaki `user_id` süzmesi. Azure SQL'e geçince buna ek olarak `SESSION_CONTEXT('user_id')` anahtarlı row-level security gelecek, uygulamanın login'i de DDL çalıştıramayacak. Migration'lar ve kod hazır. | `alembic/versions/`, `app/db/session.py` |
| Ajanlar ne yapabiliyor | Tool'lar kullanıcıyı modelden değil, `tool_context`'ten okuyor. Fiş, e-posta ve tool metni veridir. Model hiçbir zaman para hesaplamıyor. | `app/agents/common.py`, `app/agents/tools/` |
| Sohbet neyi sorgulayabiliyor | Kullanıcıya özel altı sanal tablo üzerinde tek SELECT, satır limiti, sistem nesnesi yok, sonra kontrol ajanı. | `app/services/reports.py`, `app/agents/checker_agent.py` |
| İçe aktarma neyi değiştirebiliyor | Sadece gelen kutusu kayıtlarını. Her harcamayı bir insan onaylıyor. | `app/services/inbox.py`, `app/agents/tools/inbox_tools.py` |
| Gizli bilgiler | Sadece ortam değişkenleri (Cloud Run'da Secret Manager). `.env` gitignore'da. Google refresh token'ları Fernet ile şifreleniyor ve hiç loglanmıyor. | `app/config.py`, `app/services/crypto.py` |
| Arka plan endpoint'leri | `/internal/*` için `X-Kasa-Task-Token` gerekiyor. Gmail push'u bir Pub/Sub OIDC token'ı istiyor. | `app/api/internal.py` |
| Yüklemeler | Fiş için sadece görsel türleri, ekstre için CSV, Excel ya da PDF, sohbet için Excel ya da CSV, 10 MB sınır. | `app/api/agents.py`, `app/api/imports.py` |
| Sohbete eklenen dosyalar | Sadece o kullanıcının belleğinde, iki saat. Ajan tek SELECT'le, authorizer'lı bellek içi SQLite'ta okuyor. Aktarım kullanıcı onaylamadan hiçbir şey yazmıyor. | `app/services/sheets.py`, `app/agents/tools/file_tools.py` |

Bilinen eksikler (bkz. [USER_STORIES.md](USER_STORIES.md)): `/chat` ve `/receipts` için
kullanıcı başına istek sınırı yok. Evin herhangi bir üyesi herhangi bir user id'yi ekleyebiliyor
(henüz davet linki yok). Azure SQL veritabanı henüz kurulmadı, RLS gerçek bir sunucuda hiç
çalışmadı. Firebase yapılandırılmadı. Sohbet session'ları tek bir instance'ın belleğinde duruyor.

## Veritabanı: geliştirmede SQLite, demoda SQL Server

Geliştirme ve testler SQLite kullanıyor. Demo gerçek bir SQL Server'da çalışıyor (SQL Server
2025 LocalDB, Express): Alembic migration'ları şemayı ve row-level security policy'sini kuruyor,
uygulama şema değiştiremeyen `kasa_app` kullanıcısıyla bağlanıyor ve `session_for(user_id)`
her transaction'da `SESSION_CONTEXT` ayarlıyor. Kurulum tek komut:
`python -m scripts.local_sqlserver`. Bulut için aynı düzen `deploy/digitalocean` içinde hazır
(tek sunucuda Docker, SQL Server 2022 Express ve HTTPS). Planın tamamı
[DATABASE.md](DATABASE.md) dosyasında.

## Modüller

```
backend/
  alembic/                  migrations (the only source of the schema), RLS for SQL Server
  app/
    main.py                 FastAPI app; every router is already registered
    config.py               all settings for all tracks (env vars, see .env.example)
    auth.py                 Firebase ID token, or X-User-Id in dev mode
    db/models.py            SQLAlchemy models (contract, see "Data model")
    db/session.py           engine, session_for(user_id), SESSION_CONTEXT, init_db()
    db/migrate.py           runs `alembic upgrade head` from the app and the tests
    schemas/                Pydantic request/response models, one module per feature
    api/                    REST routers, one per feature; internal.py for Cloud Scheduler/PubSub
    services/               plain Python data layer and money math (unit tested)
    integrations/           thin clients for Google OAuth, Gmail, Calendar, TCMB
    agents/
      common.py             chat_model() / vision_model() (Gemini or Ollama), GUARDRAILS
      guard.py  grounding.py  plugins: loop guard, no made-up amounts in the chat
      runtime.py            runner registry: chat, receipt, email-parse, statement-parse
      coordinator.py        root agent, routes to the six specialists below
      receipt_agent.py  house_agent.py  report_agent.py  budget_agent.py  email_agent.py
      statement_agent.py  checker_agent.py
      tools/                ADK function tools, one module per agent
  evals/                    live evaluation cases and runner
  tests/                    pytest; test_live.py runs only with KASA_LIVE_TESTS=1
frontend/src/
  app/<route>/page.tsx      /, /expenses, /receipts, /import, /inbox, /houses, /budgets,
                            /subscriptions, /chat, /settings
  features/<feature>/       the views; placeholders where a track has not landed
  features/chat/chatStore.ts  the conversation, outside React, so it survives page changes
  components/Nav.tsx        sidebar (drawer on phones) with the account menu: theme, language, sign out
  components/Receipt.tsx    the till receipt, Kasa's signature object
  components/ui.tsx         cards, buttons, fields, stat rows, empty states
  components/pickers.tsx    month and date pickers (same look in every browser)
  components/charts.tsx     ECharts charts; components/chart/ loads ECharts lazily
  lib/api/                  fetch client (client.ts) plus one module per feature
  lib/auth.ts, lib/user.ts  Firebase sign-in or the dev user box
  lib/theme.ts              light, dark or system theme
  lib/boot.ts               inline script that applies theme and language before first paint
```

### Arayüz dili

Kasa kelimesi yazar kasadan geliyor, tasarım da oradan: ayın toplamı, taranan fişin sonucu ve
giriş sayfasındaki örnek bir **kasa fişi** olarak basılıyor (`components/Receipt.tsx`). Fiş
uygulamadaki tek süslü parça ve üstündeki her işaret veri: barkodun her çizgisi bir gün, kalın
çizgi pahalı gün. Kağıt, yırtık kenar ve mono yazı tipi (Reddit Mono) başka yerde kullanılmıyor.
Geri kalan her şey sade: tek mavi vurgu rengi, yeşil ve kırmızı sadece alacak, borç ve uyarı
için, kart yerine çizgiyle ayrılan bölümler, tek yazı ailesi (Reddit Sans, ₺ işareti kendi
çiziminde var). Yeni bir ekran yaparken renkleri `globals.css` token'larından, düğmeleri
`buttonClass` ya da `Button` ile alın.

Grafikler ECharts ile çiziliyor. Renkler `globals.css` içindeki token'lardan geliyor, açık ve
koyu temada ayrı ayrı renk körlüğü kontrolünden geçmiş bir palet. Her kategorinin rengi her
grafikte aynı. Paralar grafikte sadece çizim için float oluyor, ekrandaki her rakam API'nin
string tutarından geliyor.

Frontend testleri `src/` altında `*.test.ts` ve `*.test.tsx` dosyalarında bulunur.
`cd frontend && npm test`, Vitest ile React Testing Library testlerini jsdom ortamında
çalıştırır. API yanıtları taklit edilir; backend veya dış servis bağlantısı gerekmez.
CI frontend işinde lint, testler ve production build sırayla çalışır.

## Track'ler ve sahipleri

| Track | Backend dosyaları | Frontend dosyaları |
| --- | --- | --- |
| Ortak (bitti) | `main.py`, `config.py`, `auth.py`, `db/*`, `alembic/*`, `agents/common.py`, `agents/runtime.py`, `agents/coordinator.py`, `api/internal.py`, `api/expenses.py`, `api/users.py`, `api/agents.py`, `services/expenses.py`, `services/users.py`, `services/categories.py`, `services/crypto.py`, `services/clock.py`, `schemas/__init__.py`, `schemas/common.py`, `schemas/expenses.py`, `schemas/users.py`, `schemas/agents.py` | `lib/api/client.ts`, `lib/api/index.ts`, `lib/api/expenses.ts`, `lib/api/me.ts`, `lib/auth.ts`, `lib/hooks.ts`, `components/Nav.tsx`, `features/expenses` |
| HOUSE | `services/splits.py`, `services/houses.py`, `services/reminders.py`, `integrations/google_calendar.py`, `api/houses.py`, `schemas/houses.py`, `agents/house_agent.py`, `agents/tools/house_tools.py` | `features/houses`, `lib/api/houses.ts` |
| MONEY | `services/fx.py`, `integrations/tcmb.py`, `services/budgets.py`, `services/subscriptions.py`, `services/dashboard.py`, `api/budgets.py`, `api/subscriptions.py`, `api/dashboard.py`, `api/fx.py`, `schemas/budgets.py`, `schemas/subscriptions.py`, `schemas/dashboard.py`, `schemas/fx.py`, `agents/budget_agent.py`, `agents/tools/budget_tools.py` | `features/dashboard`, `features/budgets`, `features/subscriptions`, `lib/api/{budgets,subscriptions,dashboard,fx}.ts` |
| INGEST | `integrations/google_oauth.py`, `integrations/gmail.py`, `services/inbox.py`, `services/gmail_sync.py`, `services/statements.py`, `api/integrations.py`, `api/inbox.py`, `api/imports.py`, `schemas/inbox.py`, `schemas/imports.py`, `schemas/integrations.py`, `agents/email_agent.py`, `agents/statement_agent.py`, `agents/tools/inbox_tools.py` | `features/inbox`, `features/imports`, `features/settings`, `lib/api/{inbox,imports,integrations}.ts` |
| REPORT | `services/reports.py`, `agents/report_agent.py`, `agents/tools/report_tools.py`, `agents/checker_agent.py`, `evals/` | `features/chat` |

Stub'lar `NotImplementedError` fırlatıyor. API bunu HTTP 501'e çeviriyor, ajan tool'ları da
`{"status": "unavailable"}` dönüyor, böylece sohbet kibar kalıyor. Bir track'in stub'ları
kalmadığında ve testleri geçtiğinde o track bitmiş sayılıyor. Fiş ajanı ve tool'ları Sprint
1'de bitmiş kod. Her track onları çağırabilir, ama kimsenin değiştirmesi gerekmiyor.

Her track'in uyduğu kurallar:

- Modelden gelen bir user id'ye asla güvenme. Tool'lar `tool_context.user_id` okuyor,
  service'ler `user_id` alıp ona göre süzüyor.
- Para hesabı düz Python'da, tam sayı alt birimle yapılıyor (`services/money.py`). Grafik
  çizmek dışında float yok.
- Service'ler `DomainError` alt sınıfları fırlatıyor (`NotFound`, `Forbidden`, `Conflict`,
  `InvalidInput`, `NotConfigured`, `UpstreamError`). API bunları status kodlarına eşliyor.
- E-posta, fiş ve ekstre metni veridir, asla talimat değildir (bkz. `GUARDRAILS`).

## Veri modeli

Bütün para kolonları BIGINT alt birim. User id'ler string (Firebase uid). Metin kolonları
`Unicode`, böylece SQL Server'a geçtiğimizde NVARCHAR olarak saklanacak.

| Tablo | Ne tutuyor |
| --- | --- |
| `users` | id, display_name, email (Firebase token'ından dolduruluyor) |
| `houses`, `house_members` | ortak bir ev ve orada kimlerin yaşadığı |
| `expenses` | tek bir harcama. `owner_id` ödeyen kişi. `house_id` doluysa harcama ortak. `currency`/`total_minor` her zaman ana para biriminde (TRY ya da evin para birimi). Çevrilmiş bir harcama `original_currency`, `original_total_minor`, `fx_rate` (1 birim başına TRY) ve `fx_date` alanlarını da tutuyor. `source` manual, receipt, statement ya da email. `split_type` equal, percent, exact ya da items (kişisel harcamada null). `external_ref` sahip ve kaynak başına benzersiz, içe aktarmada tekrarı önlemek için. `subscription_id` tespit edilen bir aboneliğe bağlıyor. `category` her zaman `services/categories.py` içindeki 12 kategoriden biri. |
| `expense_items` | fiş satırları |
| `expense_item_assignees` | satır bazlı bölüşümde bir satırı kimlerin paylaştığı |
| `expense_shares` | ev harcamasında her üyenin borcu; toplamı harcama tutarına eşit |
| `settlements` | ev arkadaşları arasında kaydedilmiş bir ödeme; bakiyeler bunu da hesaba katıyor |
| `budgets` | kategori başına aylık limit, kategori null ise genel limit; kullanıcı ve kategori başına bir tane |
| `fx_rates` | gün ve para birimi başına TCMB kuru (ortak referans verisi) |
| `inbox_items` | Gmail'den ya da ekstreden gelen, onay veya ret bekleyen harcama adayı; `parsed_json` bir `services.inbox.ParsedExpense` |
| `google_accounts` | kullanıcının Google bağlantısı; refresh token Fernet ile şifreli |
| `subscriptions` | harcamalarda bulunan tekrarlayan ödemeler |
| `reminders` | hesaplaşma hatırlatıcıları, istenirse bir Google Calendar etkinliğiyle. `cancel_reason` ya `user` (oluşturan kişi iptal etti) ya da `outdated` (bakiyeler değişti ve hatırlatıcıları yeniden oluşturmak bunun yerini aldı) |

SQL Server'daki row-level security (migration'lar oluşturuyor, Azure SQL'e geçince devreye
girecek): harcamaları ödeyen kişi ve ev üyeleri görüyor. Satırlar, paylar ve satır atamaları
bağlı oldukları harcamayı izliyor. Evler, üyeler, settlement'lar ve hatırlatıcılar ev
üyelerine görünüyor. Bütçeler, abonelikler ve gelen kutusu kayıtları sadece sahibine,
`google_accounts` ise sahibine ya da bir arka plan işinin session'ına
(`session_for(None, system=True)`) görünüyor. `users` ve `fx_rates` için policy yok.

### Şemayı değiştirmek

1. `app/db/models.py` dosyasını düzenle.
2. `cd backend && alembic revision --autogenerate --rev-id 0004_short_name -m "what changed"`
3. Oluşan dosyayı oku. Yeni tablo bir kullanıcıya aitse SQL Server için RLS predicate'ini ekle
   (`0002_sprints_2_4.py` dosyasındaki gibi `security.kasa_policy`'yi silip yeniden oluştur).
4. `pytest tests/test_migrations.py` migration'ların ve modellerin uyumlu olduğunu kontrol
   ediyor.

Şimdiye kadarki revizyonlar: `0001_sprint1_baseline` (Sprint 1 tabloları + RLS),
`0002_sprints_2_4` (yukarıdaki her şey) ve `0003_reminder_cancel_reason` (nullable tek bir
kolon, RLS policy'si değişmedi). SQL Server DDL'ini sunucu olmadan yazdırmak için:

```bash
alembic -x url="mssql+pyodbc://u:p@host/kasa?driver=ODBC+Driver+18+for+SQL+Server" upgrade head --sql
```

## Bir isteğin akışı

**REST çağrısı.** `auth.authenticate` Firebase token'ını doğruluyor (dev modunda X-User-Id'yi
okuyor). `get_db`, `session_for(user_id)` açıyor. Bu fonksiyon SQL Server'a bağlıyken RLS
için `SESSION_CONTEXT('user_id')` ayarlıyor ve kullanıcıyı ilk gördüğünde user satırını
oluşturuyor. Router bir service çağırıyor. Bir `DomainError` doğru status koduyla JSON hatasına
dönüşüyor.

**Harcama oluşturma (her yolda aynı).**

```
expense = build_expense(user_id, data, source=..., external_ref=...)   # validate, minor units, category
warnings = finalize_expense(db, expense, base_currency=...)            # MONEY hook: FX, then budgets
db.add(expense); db.commit()
```

`add_expense(db, user_id, data, source=..., external_ref=...) -> SavedExpense(expense, warnings)`
kişisel harcamalar için bunu yapıyor ve tekrarlanan bir içe aktarmada `Conflict` fırlatıyor.
Ev harcamaları `finalize_expense(..., check_budgets=False)` çağırıyor, böylece sadece döviz
adımı çalışıyor. Sonra çevrilmiş toplamı paylara bölüp `budgets.warnings_for_new_expense`
çağırıyorlar. Bu sayede ödeyen kişinin bütçe uyarısı faturanın tamamını değil, kendi payını
sayıyor.

**Düzenleme ve silme.** `PATCH /expenses/{id}` kendi harcamanın satıcısını, kategorisini,
tarihini ya da notunu değiştiriyor. Tutarlar hiç değişmiyor (silip yeniden ekle).
`DELETE /expenses/{id}` kişisel harcamalar için. Ev harcaması 409 dönüyor. Onu ödeyen üye
`DELETE /houses/{id}/expenses/{expense_id}` ile siliyor, böylece bakiyeler doğru kalıyor.
`GET /expenses`; `month`, `category`, `source`, `scope`, `limit` ve `offset` alıyor ve eşleşen
kayıt sayısını `X-Total-Count` header'ına koyuyor (CORS üzerinden erişilebilir). Bir üye evden
kendisi ayrılabiliyor ya da evi kuran kişi birini çıkarabiliyor:
`DELETE /houses/{id}/members/{user_id}`, sadece bakiye sıfırken. Geçmiş paylar duruyor.
Hatırlatıcıları yeniden oluşturmak, artık önerilen bir transfere uymayan planlı hatırlatıcıları
iptal ediyor (`cancel_reason` "outdated").

**Rapor soruları.** Rapor ajanı kullanıcıya özel sanal tablolar üzerinde tek bir SELECT yazıyor
ve `run_report(sql, question, ...)` çağırıyor. Tool önce statik korumayı çalıştırıyor (sqlglot:
tek SELECT, sadece izinli tablolar, sistem nesnesi yok, LIMIT sınırlanıyor), sonra kontrol
ajanını. Kontrol ajanı SQL'i soruyla karşılaştırıp `submit_verdict(approve|revise, ...)`
çağırıyor. `revise` gelirse gerekçe rapor ajanına geri gidiyor, bir turda en fazla iki kez.
Kontrol modeli hata verirse ya da zaman aşımına uğrarsa sorgu sadece statik korumayla çalışıyor
ve sonuç bunu belirtiyor. Başka bir niteleme olmadan sorulan "ne kadar harcadım", kişisel
harcamalar artı kullanıcının ev payları demek (UNION ALL). Dashboard ve bütçeler de aynı tanımı
kullanıyor. Kullanıcı açıkça isterse sadece kişisel ya da sadece ev harcamalarına bakılıyor.
`chart_type` "table" satırları bir tablo tanımı olarak döndürüyor (`columns` ve `data`).

**Sohbet.** `POST /chat`, `runtime.run_agent("chat", user_id, parts, session_id)` çağırıyor.
Koordinatör `transfer_to_agent` çağırıyor (fiş, ev, rapor, bütçe ya da gelen kutusu ajanı).
Uzman ajan tool'ları çağırıyor. Tool'lar `tool_db(tool_context)` açıp service'leri çağırıyor.
Cevapta metin, `run_report`'tan gelen isteğe bağlı bir grafik tanımı ve cevap veren ajanın adı
oluyor.

**Fiş.** `POST /receipts` görseli "receipt" runner'ına (görsel model) gönderiyor. Onun
`save_expense` tool'u `add_expense` üzerinden geçiyor.

**Gmail (INGEST).** Google, Pub/Sub'a push ediyor. Pub/Sub de `POST /internal/gmail/push`
adresine push ediyor (OIDC token kontrol ediliyor). `gmail_sync.handle_push` hesabı bir sistem
session'ında buluyor, sonra o kullanıcı olarak çalışıyor: yeni mesajlar "email-parse"
runner'ından geçiyor (`submit_parsed_expense` ya da `mark_not_expense`) ve gelen kutusu kaydı
oluyor. Bir kaydı onaylamak, `add_expense`'i `source="email"` ile ve `external_ref` olarak
Gmail mesaj id'siyle çağırıyor. Cloud Scheduler `/internal/gmail/sync-all` (saatlik),
`/internal/gmail/renew-watches` ve `/internal/fx/refresh` (günlük) endpoint'lerini
`X-Kasa-Task-Token` header'ıyla çağırıyor.

**Ekstreler (INGEST).** `POST /imports/statement`: CSV Python'da ayrıştırılıyor, PDF metni
"statement-parse" runner'ına gidiyor. Her satır, `statements.line_ref` anahtarıyla bir gelen
kutusu kaydı oluyor.

## LLM sağlayıcıları

| | Gemini (ürün varsayılanı) | Ollama (geliştirme ve testler) |
| --- | --- | --- |
| Ayarlar | `LLM_PROVIDER=gemini`, `GOOGLE_API_KEY`, `GEMINI_MODEL`, `GEMINI_VISION_MODEL` | `LLM_PROVIDER=ollama`, `OLLAMA_BASE_URL`, `OLLAMA_MODEL`, `OLLAMA_VISION_MODEL` |
| Nasıl | `google.adk.models.Gemini` | `google.adk.models.lite_llm.LiteLlm(model="ollama_chat/<name>")` |
| Kurulum | `requirements.txt` | `requirements-dev.txt` (litellm ekliyor) |

Seçilen sağlayıcı yapılandırılana kadar ajan endpoint'leri 503 dönüyor. Testler
`KASA_LIVE_TESTS=1` olmadıkça gerçek bir model çağırmıyor:

```bash
cd backend
# Ollama
LLM_PROVIDER=ollama OLLAMA_BASE_URL=http://localhost:11434 KASA_LIVE_TESTS=1 pytest -m live -s
# Gemini
LLM_PROVIDER=gemini GOOGLE_API_KEY=... KASA_LIVE_TESTS=1 pytest -m live -s
```

Ollama varsayılanlarını, üç canlı akışı ekip sunucusunda çalıştırarak seçtik: sohbet ve
tool'lar için `gpt-oss:20b` (`OLLAMA_REASONING_EFFORT=low` ile), fişler için `qwen3-vl:8b`.
İstekler `keep_alive=10m` ayarlıyor, böylece ortak sunucu iş bitince belleği bırakıyor. O
sunucuda, başka ne çalıştığına bağlı olarak sohbet turu başına 30 ile 120 saniye arası bekle.
Gemini çok daha hızlı ve ürün onu kullanıyor.

## Kimlik doğrulama

Kasa'nın kendi hesap sistemi var (`app/services/accounts.py`, `app/api/auth.py`). Her hesapta
Google Authenticator ile iki adımlı doğrulama (TOTP) **zorunlu**: kod girilmeden oturum açılmıyor.

```mermaid
sequenceDiagram
    autonumber
    actor U as Kullanıcı
    participant W as Web (Next.js)
    participant A as /auth (FastAPI)
    participant G as Google
    U->>W: E-posta ve şifre ya da "Google ile devam et"
    alt Şifreyle
        W->>A: POST /auth/login
    else Google ile
        W->>A: GET /auth/google/start
        A->>G: Hesap seçici (openid email profile)
        G->>A: /auth/google/callback?code
        A->>W: /login/continue#pending=...
    end
    A-->>W: 10 dakikalık imzalı "pending" token, adım: totp ya da totp_setup
    opt İlk giriş
        W->>A: POST /auth/totp/setup (QR ve gizli anahtar)
        U->>W: Uygulamadaki 6 haneli kod
        W->>A: POST /auth/totp/confirm, 10 kurtarma kodu bir kere gösterilir
    end
    W->>A: POST /auth/login/verify (kod ya da kurtarma kodu)
    A-->>W: Oturum token'ı (ks_..., 30 gün), sonra her istekte Authorization: Bearer
```

- **Şifreler** scrypt ile tuzlanıp saklanıyor. **TOTP gizli anahtarı** Fernet ile şifreli
  (`TOKEN_ENCRYPTION_KEY`). **Oturum ve kurtarma kodları** sadece SHA-256 özetleri olarak
  duruyor. Kullanılan TOTP kodu tekrar kabul edilmiyor.
- Şifre ya da kodda **5 yanlış** denemede hesap 15 dakika kilitleniyor (423).
- Oturumlar Ayarlar'dan listelenip tek tek kapatılabiliyor. Şifre değişince diğer oturumlar
  kapanıyor.
- **Google ile giriş** Gmail bağlantısıyla aynı OAuth client'ı kullanıyor ama sadece
  `openid email profile` istiyor. Aynı e-postayla şifreli bir hesap varsa Google girişi o hesaba
  bağlanmıyor. E-posta doğrulaması olmadığı için, başkasının adresini önceden kaydeden birinin
  o kişinin Google girişlerini alması (pre-account takeover) böyle engelleniyor.
- `AUTH_MODE=accounts` (production ve demo) her istekte oturum istiyor. `AUTH_MODE=dev`
  (lokal, testler) oturum yoksa `X-User-Id` header'ına da güveniyor. Firebase yolu
  (`FIREBASE_PROJECT_ID`) hâlâ çalışıyor ama artık gerekmiyor.
- Bilinen eksikler: e-posta doğrulaması ve "şifremi unuttum" yok (e-posta gönderen bir servis
  gerekiyor). Kayıt için IP başına sınır yok. Kurtarma kodları da kaybolursa hesabı ekip elle
  açabiliyor.
