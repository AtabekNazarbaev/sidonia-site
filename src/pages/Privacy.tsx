import { Footer, Page } from "../components/Layout";
import { useT } from "../i18n";
import { SALON } from "../config";

const UPDATED = "14.12.2026";

export default function Privacy() {
  const { lang } = useT();
  return (
    <Page>
      <article className="doc">{lang === "ru" ? <Ru /> : <Kaa />}</article>
      <Footer />
    </Page>
  );
}

function Ru() {
  return (
    <>
      <h1>Политика конфиденциальности</h1>
      <p className="meta">Редакция от {UPDATED}</p>

      <h2>Кто обрабатывает ваши данные</h2>
      <p>{SALON.legalName}, адрес: {SALON.legalAddress}. Связаться с нами: {SALON.phone}, {SALON.email}.
        Мы обрабатываем персональные данные в соответствии с Законом Республики Узбекистан «О персональных данных» № ЗРУ-547.</p>

      <h2>Какие данные мы получаем</h2>
      <ul>
        <li>имя, которое вы указали при записи;</li>
        <li>номер телефона, которым вы поделились в Telegram-боте салона;</li>
        <li>идентификатор вашего аккаунта и чата в Telegram, чтобы присылать подтверждения и напоминания;</li>
        <li>данные о записях: услуга, мастер, дата и время, цена, статус записи, выбранный язык;</li>
        <li>зашифрованный необратимым способом отпечаток IP-адреса для защиты от массовых ложных записей. Сам IP-адрес мы не храним.</li>
      </ul>
      <p>Сайт не использует рекламные и аналитические cookie. Cookie ставится только мастерам салона при входе в их панель.</p>

      <h2>Зачем</h2>
      <p>Чтобы записать вас к мастеру, подтвердить номер телефона, напомнить о визите, сообщить об отмене или переносе и защитить запись от злоупотреблений. Рекламу мы не рассылаем.</p>

      <h2>На каком основании</h2>
      <p>На основании вашего согласия, которое вы даёте, отмечая галочку перед записью и делясь номером в Telegram.</p>

      <h2>Где хранятся данные</h2>
      <p>База данных размещена у провайдера Supabase в дата-центре во Франкфурте (Германия). Германия входит в Перечень иностранных государств, обеспечивающих равноценную защиту персональных данных, утверждённый постановлением Кабинета Министров Республики Узбекистан № 415 от 29 июля 2026 года.
        Сайт работает на платформе Cloudflare. Сообщения доставляются через Telegram. Данные передаются по защищённому соединению (HTTPS).</p>

      <h2>Кто видит ваши данные</h2>
      <p>Ваше имя и номер видят мастер, к которому вы записаны, и владелец салона. Технические провайдеры (Supabase, Cloudflare, Telegram) обрабатывают данные только для работы сервиса. Мы не продаём и не передаём ваши данные третьим лицам для рекламы.</p>

      <h2>Сколько храним</h2>
      <p>Три года после визита. После этого записи и данные клиентов, у которых не осталось записей, удаляются автоматически.</p>

      <h2>Ваши права</h2>
      <p>Вы можете узнать, какие данные о вас хранятся, исправить их, потребовать удалить их или отозвать согласие. Для этого напишите нам на {SALON.email}, позвоните по номеру {SALON.phone} или напишите в Telegram-бот салона. Мы ответим в течение 10 рабочих дней.
        После отзыва согласия будущие записи отменяются, а данные удаляются, если закон не требует хранить их дольше.</p>
      <p>Отменить конкретную запись можно в любой момент кнопкой «Отменить запись» в Telegram.</p>

      <h2>Изменения</h2>
      <p>Если политика изменится, новая редакция появится на этой странице с новой датой.</p>
    </>
  );
}

function Kaa() {
  return (
    <>
      <h1>Qupıyalılıq siyasatı</h1>
      <p className="meta">{UPDATED} redakciyası</p>

      <h2>Maǵlıwmatlarıńızdı kim qayta isleydi</h2>
      <p>{SALON.legalName}, mánzili: {SALON.legalAddress}. Biz benen baylanıs: {SALON.phone}, {SALON.email}.
        Jeke maǵlıwmatlardı Ózbekstan Respublikasınıń «Jeke maǵlıwmatlar haqqında»ǵı ÓRZ-547 sanlı Nızamına muwapıq qayta isleymiz.</p>

      <h2>Qanday maǵlıwmatlardı alamız</h2>
      <ul>
        <li>jazılıwda kórsetken atıńız;</li>
        <li>salonnıń Telegram botında jibergen telefon nomerińiz;</li>
        <li>tastıyıqlaw hám eskertiwlerdi jiberiw ushın Telegram akkauntıńız hám chatıńızdıń identifikatorı;</li>
        <li>jazılıwlar haqqında maǵlıwmat: xızmet, sheber, sáne hám waqıt, baha, jazılıw jaǵdayı, tańlanǵan til;</li>
        <li>jalǵan jazılıwlardan qorǵaw ushın IP-mánzildiń qaytarıp bolmaytuǵın etip shifrlanǵan izi. IP-mánzildiń ózin saqlamaymız.</li>
      </ul>
      <p>Sayt reklama hám analitika cookie fayllarınan paydalanbaydı. Cookie tek salon sheberlerine óz paneline kirgende qoyıladı.</p>

      <h2>Ne ushın</h2>
      <p>Sizdi sheberge jazıw, telefon nomerińizdi tastıyıqlaw, keliwińizdi eskertiw, biykarlaw yamasa kóshiriw haqqında xabarlaw hám jazılıwdı qıyanetlerden qorǵaw ushın. Reklama jibermeymiz.</p>

      <h2>Qanday tiykarda</h2>
      <p>Jazılıwdan aldın belgi qoyıp hám Telegramda nomerińizdi jiberip beretuǵın razılıǵıńız tiykarında.</p>

      <h2>Maǵlıwmatlar qayerde saqlanadı</h2>
      <p>Maǵlıwmatlar bazası Supabase provayderiniń Frankfurt (Germaniya) maǵlıwmatlar orayında jaylasqan. Germaniya Ózbekstan Respublikası Ministrler Kabinetiniń 2026-jıl 29-iyuldaǵı 415-sanlı qararı menen tastıyıqlanǵan, jeke maǵlıwmatlardıń teń bahalı qorǵawın támiyinleytuǵın shet el mámleketleri dizimine kiredi.
        Sayt Cloudflare platformasında isleydi. Xabarlar Telegram arqalı jetkeriledi. Maǵlıwmatlar qorǵalǵan baylanıs (HTTPS) arqalı uzatıladı.</p>

      <h2>Maǵlıwmatlarıńızdı kim kóredi</h2>
      <p>Atıńız benen nomerińizdi siz jazılǵan sheber hám salon iyesi kóredi. Texnikalıq provayderler (Supabase, Cloudflare, Telegram) maǵlıwmatlardı tek xızmettiń islewi ushın qayta isleydi. Maǵlıwmatlarıńızdı satpaymız hám reklama ushın úshinshi táreplerge bermeymiz.</p>

      <h2>Qansha waqıt saqlaymız</h2>
      <p>Keliwden keyin úsh jıl. Sonnan keyin jazılıwlar hám jazılıwı qalmaǵan klientlerdiń maǵlıwmatları avtomat túrde óshiriledi.</p>

      <h2>Sizdiń huqıqlarıńız</h2>
      <p>Siz haqqıńızda qanday maǵlıwmatlar saqlanatuǵının biliwińiz, olardı dúzetiwińiz, óshiriwdi talap etiwińiz yamasa razılıǵıńızdı qaytıp alıwıńız múmkin. Bunıń ushın {SALON.email} mánzilge jazıń, {SALON.phone} nomerine qońıraw etiń yamasa salonnıń Telegram botına jazıń. 10 jumıs kúni ishinde juwap beremiz.
        Razılıq qaytıp alınǵannan keyin aldaǵı jazılıwlar biykarlanadı, al maǵlıwmatlar, eger nızam olardı uzaǵıraq saqlawdı talap etpese, óshiriledi.</p>
      <p>Belgili bir jazılıwdı Telegramdaǵı «Jazılıwdı biykarlaw» túymesi arqalı qálegen waqıtta biykarlawıńız múmkin.</p>

      <h2>Ózgerisler</h2>
      <p>Siyasat ózgerse, jańa redakciyası usı bette jańa sáne menen payda boladı.</p>
    </>
  );
}
