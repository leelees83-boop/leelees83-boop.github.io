/*!
 * manseryeok v2.0.0 — Korean Saju (Four Pillars) / Manseryeok calculation library
 * License: MIT © Yoohyojun (https://github.com/yhj1024/manseryeok)
 * npm: https://www.npmjs.com/package/manseryeok
 *
 * 이 파일은 `node_modules/manseryeok/dist` (npm manseryeok@2.0.0)를
 * scripts/build-vendor.mjs로 브라우저용 ESM 단일 번들로 감싼 것입니다. 소스 수정 없음.
 * 원본 CJS의 공개 export만 named export로 노출합니다.
 */

const __factory = {
  "astro/solar-terms-data": function (module, exports, __require) {
"use strict";
/**
 * 자동 생성 파일 — 직접 수정하지 마세요.
 * 생성기: tools/gen-solar-terms.mjs
 *
 * 24절기 절입 보정표 (1800~2300).
 *
 * 출처: 6tail/lunar-javascript 의 천문 계산값을 개발 시점에 추출(tools/gen-solar-terms.mjs).
 * 저장값은 런타임 Meeus 근사 대비 '분(minute) 보정'을 base64 1글자(-31..31)로 패킹한 것이다.
 * 실제 절입 분 = round(Meeus 분) + 보정. 범위 밖 연도는 보정 0(=Meeus 근사, 오차 ≈ 수 분).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SOLAR_TERM_DATA_MAX_YEAR = exports.SOLAR_TERM_DATA_MIN_YEAR = void 0;
exports.solarTermCorrectionMinutes = solarTermCorrectionMinutes;
exports.SOLAR_TERM_DATA_MIN_YEAR = 1800;
exports.SOLAR_TERM_DATA_MAX_YEAR = 2300;
const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/';
const OFFSET = 31;
/** (year-1800)*24 + index 위치에 보정값 1글자가 담긴 패킹 문자열 */
const PACKED = [
    'fjejeiehegeeececgdjgmhmhlgkekflgninjmhjgffdededgeggihlkomrmrlpjlfiefdfehfjhkikijighehdhchchdiejfjflgmglgjghghihkimhlfibe',
    'ZdYeafdjflgmjnlnnnnmmiieedcdffihlhlfjdicieigjgjgifieifihiihiehcgcjelhnhmgjcgZdYcYcaeefhhkimkokokoilhkfididjfkhkikiiihggh',
    'gijkkmmolokoimhmhmilhlhlhmjnkokmiigdebfchemipkpkpjoininingkghgghhkhlilhkgiehdiflhnjpjokmkljkkkkjjkjkklllnkmhlfjcgafaebgd',
    'iflhminilijhghdgchchcgbfaeafafafZfbgehhjkklikgidfcdbdbgciejfkglhkhkhhefbbZbaceghikjmhmglhmhmimhlgkeibfaeZcabaacafdkhokrm',
    'qknhkdgaeYdZecffhiijikiljkijhifheidjelgmhmjljlilimlompnomkjfgbfZfagcidjfliplsnsormmhgecebgdigkgkfjeiekfkgmgkgjgihijjljlj',
    'jiihhhkjnlqlqjnhkehcfcfdgehfkimmpqpsorlpilfjdiciejfkfkejeiehghihkhkhkgjfjfieiejdidjekhmknnmmkjhecbbbbcdgfiflgnjplrmpknij',
    'dgbebgchfgfeebfbgciflgmhmglfjeidhdgbebccbfejimjmikfgbdYcWbWdYecheihkjklmllkkjjhghehdidididhcgchdjgljolqmpmmkhifiejejekek',
    'gminjpingkdgbcacddhhlinknkmkmknjnhlgkejeifhgihighfgfhgjklnmqlpkoimgkfjejfkglhokolollkiiehbfafagcielhnjpjoinhlhihhhghefdd',
    'bcbcbdcgchdkfmiolplnkkggddadaedhiiljnjnjojnilfhbfZeZebifljmllljmjmjojnjmhkehbeZdYeZeaecggikmooqppnmjiffbdYcZfciflhlilili',
    'lhjgjegeffegejgmiojojoiniokplqlpikffcbaacbgdifkhljnlpmqkohkcgZbYbbefgiiiigggfgghfieidididiekglilhkgjgkhljmmllhjdhaeZeZfb',
    'gdjfmiokqmrnolkjghdgcfcfeifjgjgidichchdifhghghggfgfhghgghfhejflhninhkegadYcYdagdjijkkmkolqlpjngkdhbgcidkfjeidfddeehgkili',
    'likgjfjeidhbhbfbfdhhkjlkliiffccbbcbfchekgmininjninimhmglhkhiigigjfjeididjflipmsmsmqjmhjiiiikikikjkjkkljlgkdibgbgdiglknmo',
    'kmjlikikjikhkgkflflglfkfkfjdjejhmjolnnlnjmgkgkfjekgkhlhmglgkehdfdcdcccefghijlklilgkejdhdidhegdebdZdZcadbdccfdhflhninhldh',
    'beYdYfahejgjhhhgjgjfiehbeaebfdiekhmhlfjfhgiijkkjjihfedbcZbXcYdZfbiflinlqmpknhjegcdccediekfkfkfkfkflglglglgkgjijlkmjlhkgj',
    'hkjomqmqlngjcfadaddffiijjkkmnoooomnhjdhbgciejgkfjdhchdhfjijjikhkglhlhmgkfkejekgmjplplnkjifgcfcecfdhgkimjplrlqkojkhhffdfd',
    'fegehegeeedgdielgmimhlgkeidhcgbgcfdfggkinkojmfibeYcWcYeahdkflhlkmnnolnkjghefegdgdgbfZdYdafdihlkmkmikgheedccZcYcYeahekglh',
    'mgleibeYcXbacddhfkglhlhlinimhmhmgkdidfcedeeefdeeggiknoqoqmoildhcgcgeigjhkhlilikijgfebeZeagdjgnhninhmhmhmhmikhiigheiehdhe',
    'heiejgliolqmrlpkmijhgffgghiikllmlnjmgkeichbebfbgdiflimimjljhjgjglflfjdgaeYdYdZfbgdifjjlmnpnolmghcdZcZebhflgmgmhlikikiigg',
    'eecddefhiililhlgkgminjoknikdgadYbYaaZdbhekhnkqmrlpkngjcfZeZebffhijkikikhjhkjlilikgkekfkhlimjljkikjmkomomlkfgZdXcXeahdjgl',
    'hnjolplpkmihfccZdbgdiekfjeididjekflfkfighhgigighfhgigiiljokojngkdfbdZcZdbfejhmknmnolojmhkehbgbgafbhchchcfcfdeffigkhmhkfi',
    'dgcfbgchchdiejilkllkkhgdbZaZabddhgkhniniokolnjmhjehdhdgegfffbeaeagckgmjpkpingkeicgbecdddfeifkhlhlhjfidgafZfahejgkjlkkkjj',
    'jjkjklkljlikfkejeieieheidigljpmqnpnlkhjeidjekgkfkfkejekejdhdfcdeehhljnkokmikgifiejekfkgjfhghfhffefeeeffhjimjninimfjeidhd',
    'iejgmhlhjggfeebeafafagbhdiekglgkdicgbeceffhegdeabYaYbZcaeafbidjgljmkliifebcZcbeeghfieichbidididhcgbgchdifkhihfgdfchdjgmh',
    'mhkehaeYcWbWcYdceggjjllnmnllijfhcfafbhdjfkgififheigkilklllkikhlhlhmhmglgkgmjplqlpjkgecacZebhejglhninjplqkoilfgcedeefhghg',
    'gffefehgjhlininhmgkgjfififheigkimmmolnhleibeZdYdZgcjgmiokplplmljkhiehcgbfbebebfaeZeagcihkkllkkigfccbbbbdcecgdjfmjojnikfg',
    'adYbYcZedhghjhliniojojnhkeidhbfaeYdYbYZZadchglknlokmhjehaeYcXcYcaeehgihjijhifgedcacZdahdjflflgkgkglhmjnjmjjhfebeaeafagbh',
    'djfmkqmsmrknhhddccddgeififififigjeichbgbfdhfjikjkijgihihikjmimhlfjdicgbgbgbhdjfljomponplnilficgbgdjfkhmhmgkfiehfffffefef',
    'eggihjhjgjeiejekglikhieeabXaXbacddgfigmiplqlpjmfibfZdZfcjfkhihfifjfkgkfkfididhdidjfkeiegefghijlkljigecbYZWaVbYfbiflinkom',
    'plojlhieecccbfcjelfkfjejdjekglhmhlgjghhgjhkhlhkgkgmjnlpknhkbfYbXaZdeghjkllllmmlljkghcgaeZfagdheiehdhcheigjiijhkfkfjejejd',
    'ieiekfmhojnjmihgdeacYbZcafejimkojojnimgjehefcdccbdbdceddecebgcielhmilhjegaeaeaecgeghgihminimhkdgZeYcYeahelhnkmklllmknklj',
    'khifhegdgbgafaeafdhgkjnlomnlmiifedceafbhdjekglglgkglfjeidgdgggjinknjoimgkglhmjpjojnhkegeffegfgfgfhiklnnrnqlohkdhcgdhgkhk',
    'hjgiehfhfffdgdhciejflhmhlgkeicidifkijjijgiehcgbfbgdheiglhnjokpknjjiggeeeeefgiiihiegcfagbgcgcgdhdgdheieifhfeecfchekglfjcf',
    'YcWbWcYeafdgfgiilkolojlghcdZdafcidjejdgcedffghihihhhghghfieidhcgafchfkimimhkehbdZaYZbZebiekgmhojnjoinhlejdhdgfghgjhjfieh',
    'ehfkjnlpmpkpimilhkikjjiihjjlknmnmklfhbfZeagdjgminjojojojmkkjhhfheidjeididichchdjfminknlmlkkijghfhehfihljnkojpimgjfhdebdc',
    'edhgjilklljmimhlgkfjeicgaeYdYdYdZdadcegglkplpjngjcfZeZeZfahcifihjklljkhhddbbabbeciekflfkgkhlkmjmjmhkfidfccbZbXbXdZgdkhok',
    'rlqlpildgbcYaaadcgeifjfkfkgkglfjdichcheihjjjkijhihijlmonplnhjcgZeZebgdheigljomqpronmiidgaeagcjekfkejejejekfighgfhfigkhlh',
    'lhjgjgkglhojpkojkhhfecccddefhijmmonrnsmqknhkdhcgchdkglikhjhhheiekfkfkejdidiejfjekejehfiijmkmikfgbcYaYbZeciekgmjomqoqoolk',
    'ggddbddfhgjgkeididjfkglhlglgjfieifggggeheiekgmiojnhlehaeXbWbYccfhilknkmkmjlikhifhcgbhchejgkgjghfhfihkjnmnnkmhkfkfkflhmgl',
    'gmhninjnhkfgcbbYbYfcjglinjnjnjnhmgkfidfdeeeffgfgffegfgfihkhminhmhlfifhdgeheigkillmlklhkeicfZeYdZeaielhnjnjmjjihifiehdgbf',
    'ZcZdYdZeZfZfbhfjjlmnmkjhfecbbaccfdifkgmhminjmhjfgceaebfehikljmiminhnjojoinimfkdhaeZdabccedigkjolqnqmpkmfibfZfbgeiijijjii',
    'ihiijijjhigjfkgniojnjmikgkhliolqnomkjfgcgbhdjekglgmipkqlrlpjkgfededhfjgjgiegdgchchdididifihjikjkjjhighgghhliminglfichbfa',
    'fbgciekhmjnmmnknjlfjdhcgbhdjflfkeicgbfdfffhgjhighfhfhfiehdgagbhejhliliiefbbZbZcceffigkgmiokpkoingjdhdidifjgifffcfbfcifkh',
    'mjnjmimglfjdhdfdeedfgihjjljjiiffbeZeZgbjfliljmjlimimjlkljkjikglglglfkeididjgnjpmsornomklililhlhlhlhnjnkpjnhkfhcfdfghjjll',
    'mllllklkmjlhlglglgkgjfiehdhdiejgkjmnmpmqlpjohkejdjdjfmhnioknkkjijghegcfbfchfjhmjmimglgkhkikijihfecbabZabbcaebhdliolqlpkl',
    'fhadYcYcaedggfifkhlhmhleidhbgagbiekgkhjihjhkjmknknkliidfadXbWbXcafdiillonqoommjigcdZdYfbiekflgkfkflgmhlilhjhghfjgmininhm',
    'glgnjpmrmrkmggdcbbccffigjjllonqosnpjmeibeaecgeigigififighihjgkgkflfkfkfkfkfkfkflhnlonnnkmgjcfZeZeagdkgmjqlrmrnroomkjgfee',
    'deegfhgjfiehcidjglimjmikfidhdhegfggehekhokqkqjmfhaeXcXeZgdihkkkmmpmqnqloikfidhdiejdjeidgdgfhijlmnnmmllkiiehbgagbgdhekhli',
    'mimgkfgcdaaaZdbhflhnjnjnjninininhlgjghgfhfifjeiehfjhlkpmrmrkoikfifhghhiikjkjllkljkhidgZeZfcifkhnkokojmimikjiigifjeidichc',
    'hchdiekglinkomnmlmjkgiegdgeihlknkojnhmgifhdfcdcdcfeiiklmmklhkfkekflgkehbeZdYdYdaecfefhgliolqlpilfhbfaeagcjfliljkkjkikijh',
    'iffegfhgkhmiojoimililjmknlnklhiffebdafbhdkgmhnjqlrmqkpilfidfefhgkinjmhlfjfkgkhminimimimkmnnonnlljjijknmpnpkmgjcgbgcgfihk',
    'iljmkolomnmjkficgchdjflglfjeichcheifighigkhkgkgkgjfjfidjekhmimilhhfedccbbcdfgjkknlokojoinhkfidgcfcgdiehegdecbebhekfmgmhk',
    'fjdhchbhcgcfcffhjjmjnilfhcdZcZdagciekglilkmlmmmlkijhhghhghehdgafZeagdjhmkplqlojlhifeecebgchdjekflhlglfkdhbfaecffhkjmkljk',
    'hjhkimknjojnglfjfhfhfhfhfhgjjmnqrqsnpjnglejejfkglglglililikhggdfcheiglininimhmhmgmhmiljlkjjhifgdfdfdffhglinkrlrmqlnjkghe',
    'gdgeigkjkkjlhkfkfkejdichchcjekgkgkghffgfiglglgjdfZbWaWaWbXdZecgfjkmnmnlkhgdcbbacbfdidjdidieifjgjfifhehehfggfieidididiflh',
    'ojoimgjcfYbXZYZbbfdiglinkomqmojleibfaebgehhiihhgffghijlkmkmilglglglhlhkgkgkhnkpnqnnlhhbeYdYeagdkflhnjpkqlqkmiifeececgdgd',
    'gdgdfdgdiekflglhkijhiggffefegfgiilkokpkohkehaeXbXcZgdjhlknmmnmnloimfjcgbfZeagbgbgagbfcfgikknkmjkfgdebeaeafagciekhmknlmji',
    'feaaYaZbddhfkhminjpkqlpknilfjdhdgcecdcbdbfbhdjgnjokojngjdgZdYcZbcdgfhgjhihihiggdfadYdZfbigkimjlhjgjgjhjijihidhbfafagbhbg',
    'bidkgnjplpmnjhgdfcebgcifkgkfkfkfjdibfacabbcefghjjjijiihifieiejejdhdfbeaeaeaecgfihjkkmjojnhlficgZeZgcjflhmhkghfffdfcebeae',
    'afbgejgkgkeidhcfeghhihfecaZYXYYZbaebgdielinkojnhjdfZdZdaeeghgjfididjdjejejeidjdjekgkhiihigheigjhlilikgicfZcWcXdaffhhkjkk',
    'llmklkkiggcfbgciekglhkfjdidiekhljmjkkijhlhlhmhlfkekglhnioimghddbabaddhfihkjlkmjnimfkdhbfadbededfdececdbcccfdhdjejeidicgb',
    'fbfbhchdifjijjhjegbeYbWaWbYfbiflglglhkhihhgefcdbbababacacZcXcYeagejhlikgidebcZcZbbbdbfbhekgmglficfZdWbXdZfdhghigjhkhlhlh',
    'lgkgjeidhafZdYbYaZbccefijllmmmkkfgbeYcXdZfbfcgdgdhdgdheheedcdbfcielglfkdididjflhmjnijgffdebebfbfbfchfkiplqlpjmgieeddeeef',
    'gffgfffegegchbhbhchdifjfjfjeidgcgegggjhlhlficfZdXdXdYfahdjgljmmmmkmijegbdbdcfdhdhcgafZebededfddcdbcbdcddcdZbXcXdZhdjeieg',
    'acWZUXTYVZYaZZdcgekgmhmgjcfZcXbWcXdZdacaabacaecfegehfhehdgbgbgafadbcbfehgjhjghedbYYUXTZWdZgcjekfkglglgkficebbcaecgdhdhbf',
    'aeagdigmhmhmhjfhfggghfhfgeggiiljmikehadXaVZXcbfehgjhkikjkjhiegaeZdYeYeZdZdYeZeZeagehghigjgidgbeZdYdZebhdjflhmhkghedbaZWX',
    'WXYbcegjhlhlglglgjfideacZbXZWZXaYaZZaZebhelhmhmfiaeYcVbVbXdaedfghjilikgidfZbWaWaXeahdifjhjijjjijiihhgfeccZbXbWaWcXdZfdig',
    'ljokojlfgbaYWYVaXdagbhcgbgbgcgagZdYbYaZaddgfifiegdfdgfjglgkeiaeYbXZYaZbbccedghkllmjlfibeYbXbXcZebgcgbfafbdbcbabYdYeZeagc',
    'hbhbhbgbfbgchegfgfddaaXYWYXZZccfdielhminikhhddabYaYbbedffefbeZdZfafbfaeZdYdZeafbfbdaaaZdbgejeicfZbUXSWSYUaXcZecefgiikjjh',
    'gddaaZaZbZfbgbfaeZdZdbecgdgehehffedecfbgafZfZfbhdjejdibfYbWYWXYZdchekfkfjeifieidgaeZeaebeefgffddbbacceeigjhlgkeidieieiei',
    'eheheifighfdcZbVZVaWdZgchdjeieichbfacaZaYbYbYbYbXbXbYbXcXdZfafcgdfddccbaZaZaabccedgcgbgaeZcXZUYTYTZXcagdhfgfdebfafafZeYc',
    'WbVZUZTZUZUYUXWYbbgfjgjefbcYaWZVZVbWdYeaebfdfefdeabYZYaaacbechcichbhchdiejfjeidgacYYYVYVaVbWdZfbjelhmhlfibeXaWYXabbecebd',
    'acadbecgcfafaeZfcgehfhdfcebecffijikgidgZdXbWbXcXdZfbhflhmjmjjhefacXbYcZeaeafZdYdYeYeadbddcdddcdcdcdbcbdadafcidkfjehdeZaW',
    'YVYVZYcbeefhgkhmhmfibfZbVaVaXdZeZcYaXZYYbZebfbfadZcYcXcYcWbVZUZXbbefggecaZWVTTSTSWUZVbXdZgdieifidfbcYaXZXZZZbYbWbVbVbXdZ',
    'gbididhcgbdZaZZZYaYbZcZecgdgdgaeXaUXSXTYXbceffffefegfffefceZeYdYeZeaeZdYdXcYechfjikihhdgbfafZeafafbhciejeidgacYYXWYWZYcb',
    'fdheiehehchbfaeZcZcZaYZXYWYWYXZaacbfdiekejcgaeXbVZVaXcZfcgeggegcgbeXbVZSYTZUcYebhchcgcedefdfcebbYYVWUVTWTXTZVaXdbgfjilhj',
    'eeZaWXTVVVYXbYeagbhchchbfZdXbVbVbXbadddgdgchdidiejgkfjcfXbUXSWSVVXZZcbeehhiijhiefZaTXRXSYWbadadZcZbZdadbdcbbZbXcYeZfbgbf',
    'aeZfafciejfgdbZWXTWTYUaWbYdbgdjflgkeibdYZWXXXYYaabaaaaZaYbXbXcXcYcYcZcZcZdZdYdZcaccdfdhdhcfYbVYSXSXUbXeahdifihiigiegbdYa',
    'VZWaYcaeZdYcXbWaYcbdcdccbbaaZZZaaZaXaVbXdagchdgadXZTXRWTXWZZbdbfchdididicgaeYcXcYcYdacaaaYZXaXbZdcgehfjehcfZeYdYbZcacbdb',
    'dbdcdbcbZYWYTZUbYechdjdhbfafafafcecdcbdbfbgbfafYdXcXdZgciekfjegdedcdcdcdcecececeaeYdWbUYUXUYXaZdcfegdfcecbbYbXcWcWcXbWaU',
    'ZUZUaUZVbXbacccfcfbeZcWZUYUZVbYeZgafadZcaaZYXVWUVUWWZZcbeceZdXcXbXcZcabXZUXSURTRTTUVTXUaWeahdjeicfXbUYSWSXUZYaaacZdaeaea',
    'eZcYbXbXbXdYeaebecdcccddefgghgeeabVXSWRXTZWbYdagchfkgkfhddaYYUYUaXeZeZdYdXcXdYeafbfcebccbecfcgbeadadagdiflfkdgZbXYWWWXXY',
    'ZabddfghihjficgYcWaWZWaWbXbXbWaWZXZZacafbfbfaeYdXcWbWbWbWcYebfegfffbcXYTURUTWVaYdZgbhcieififfccZZWYXZYZZYYVXTWSYVcYfbgcg',
    'aeYcVaUYUXTVTTVUZYdagbgbeXaTXRWQWRYUZWaZaccedfefefcdacZcYbWaUaUYTWUXVYWbafdhfighfdcZaVYTZUaVbXcYdZeZfaeZcXZVWVUYWbYebfbf',
    'aeZeafbgbhbgbeZbZaZZaZZXYYZYbcfejglhleicfZcYcYbYcaebecfdedccZbWaUZUZUaXdZfagbgafaeadbcbbcacYbVZUXSXUYVaWcXebhdhfiggfcbZX',
    'WVVWXYZdbfbfafZeZdYcXaVXTXUYWbZebedccZdZeZfagbfYcUYRVPTPVQVTXWYabeeigjghdeZaUWSVSXTaWdZdbecdcdccccbbaaZZZYbYdZeZfbeafaea',
    'gchcgbfZaVVSRSQUSYVcYfagchdidjchadWYSVTUWXaZdacZaXaXZYcYdZdXdXcWbYbacbdbcZbZcceffgefacWYSWQVRXTZXcZfbhdieiefcaaWYTXSXTYU',
    'ZWaWaVZUaVaVbXaabbabYaYZXYXZXZYbYcYfahcgbfabXXUURTRVTYYccdfdgdidichbfYcVZTYTYUZVaVZWXWVYXbYebgbfZdXaWZUYTZTYUYVZZbcdfeec',
    'bYYVUTUSVTYVcYeZfagbgdfdfcebdacabZZZXaVaUaVZUaWcYfbiejejcfabXXXWYWaYbYcYcYcYcYcXbWZUZUYWaacdfffddbbbbabcbeaeZdYdXcXbXbXa',
    'WaVaWcZfeggggdgaeXbWcXcXdZfafafYdXcWYVWWVWUYVaXbZdaeadZcWbVaVaWbXaYZXXVVTUTUUWWXYYaYeafbgcgadYaUXTXTYVbYcZbZZZWZVZVaVZUY',
    'SYTYUaXcYdXbWYVWXXZYcacZZVXSTRSPTPVRXSYVaYdceegeebbYYVVVVVVYWbXdXcWaWaXcXcYdZeZdadadcbdaeZdYcXcXeagcidhbeXaTWSUTVXXaacad',
    'bedfegfgceZbVZUZWbZcacaaXZWYWaZcdefdgcgbfZfafaeZdXcXcZgcheheecaaVYTXSXUZWbYdagbgcichbeabYYYYYXYWXWWVWUWUWUYUaXdafbfbdYaX',
    'YUXUWUYVYXZaaebgbgadXbTWQVQWRYVbXdadbcdcecfbeZcXaVXTXTWSWQVPUPTRVWZacededbaYXVVUTURURWRYUaXdaebdZbWZTWSURUUVXVaXdXdYeZeZ',
    'fafafZeZcWaVWTUUTUSWTXVZYdcgeificfYaTXRVRVVXXYYZYZYZYZZZZXYUYTYTZWbYdZeZdYcYbYdZecedccZbXaUZUZTZTaVaXeahdjfkfhdcbZZWYVYW',
    'ZYbZdadZcXbWbVaUYUXWXXYXaYbZbabaaaYaXcYeYeYcVZTWQVQVRWUZWbZdddgeieicfYbUXRWSXUbXdYdYcXaYaaZaZZWXWWUWVYWaYbXbVaUZVaYdbebc',
    'YYTUPROQQQRRVUZWcZgciejehaeXaTXRVSWUXXYZXbWaWbWaWcXcYdYcWbWbVaXZYZZZZZZZbcddfddaaVWQTNSOURYWbZcbdbecfbebcYXWSURWSYUaWbWa',
    'VZUZVaWcYeadabaZaYaWaXbXaWbYcafbhbgadXZTUSSRSSTVWYZacdeedfbeZcWaUXSWSWRWSWSXSWTWUWWXZYbZeZeXcVZTXRWSXTYUaXcZdadccdZaWWST',
    'PROSRXVbYfafafbfbecdabYYWWUUTUTUVTVRVRWSYVbYebgbfZbWYTWRVSUTUWUYWbYeYeZdXcVZTXSXRXTZWbabcbdbdacadacbdbeacXaUYSXSWTWVXWYX',
    'ZZdbfegeedZZUXSWSYVbXcXbWaVZUZUZVYVXVVXVZXdYeaeYcWaUZUaWcXdZdYaYXXWXVXVXWXWYXaadbfchbfZcWZVXVXVYXaXaXZWXVVVTVRWRWRXSYTZV',
    'bWbWbWaUYTXUVVWYXbWZUXSVQTPUQVRXTZUbWcYcbccbaYXVTTSSUVXWaWZUYSXRXSXTYUXVXUXTYUYWYWXXTVRVQXTaWcXbVZSVOSNRNSPTSVVVYXaYdZdZ',
    'dZbWZUYSXSYTZVZWYWXVVVVWWXZaacccbdZcXbWbWbWaVZVZXbZdaeadYZVUSQSQWSZWcYdYeYeZeZfZdYcWYVWWXYXaXbXZVYTWVYWbYeafbfadZbZaYZYZ',
    'YZXZYabcdceacWaUXRWRVRWT',
].join('');
/** Meeus 절입 분에 더할 보정(분). 보정표 범위 밖이면 0. */
function solarTermCorrectionMinutes(year, index) {
    if (year < exports.SOLAR_TERM_DATA_MIN_YEAR || year > exports.SOLAR_TERM_DATA_MAX_YEAR)
        return 0;
    return ALPHABET.indexOf(PACKED[(year - exports.SOLAR_TERM_DATA_MIN_YEAR) * 24 + index]) - OFFSET;
}

  },
  "astro/solar-terms": function (module, exports, __require) {
"use strict";
/**
 * 24절기(節氣) 계산.
 *
 * 절기 인덱스는 0=소한 … 23=동지 순서이며, 각 인덱스의 황경은 (285 + 15*index) mod 360.
 * 짝수 인덱스가 '절(節)'로 월(月)의 시작을 결정한다 (예: index 2 = 입춘 = 인월 시작).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.SOLAR_TERM_NAMES_HANJA = exports.SOLAR_TERM_NAMES = void 0;
exports.solarTermInstantMs = solarTermInstantMs;
exports.getSolarTerm = getSolarTerm;
exports.getSolarTermsOfYear = getSolarTermsOfYear;
exports.sajuYearForInstant = sajuYearForInstant;
exports.sajuMonthForInstant = sajuMonthForInstant;
const sun_longitude_1 = __require("astro/sun-longitude");
const validation_1 = __require("validation");
const solar_terms_data_1 = __require("astro/solar-terms-data");
const SOLAR_TERM_MIN_YEAR = 100;
const SOLAR_TERM_MAX_YEAR = 9999;
const MS_PER_MINUTE = 60000;
const SOLAR_TERM_CACHE = new Map();
function assertSolarTermYear(year) {
    (0, validation_1.assertIntegerInRange)(year, SOLAR_TERM_MIN_YEAR, SOLAR_TERM_MAX_YEAR, '절기 연도(year)');
}
/** 절기 이름 (한글) — index 0 = 소한 */
exports.SOLAR_TERM_NAMES = [
    '소한',
    '대한',
    '입춘',
    '우수',
    '경칩',
    '춘분',
    '청명',
    '곡우',
    '입하',
    '소만',
    '망종',
    '하지',
    '소서',
    '대서',
    '입추',
    '처서',
    '백로',
    '추분',
    '한로',
    '상강',
    '입동',
    '소설',
    '대설',
    '동지',
];
/** 절기 이름 (한자) */
exports.SOLAR_TERM_NAMES_HANJA = [
    '小寒',
    '大寒',
    '立春',
    '雨水',
    '驚蟄',
    '春分',
    '淸明',
    '穀雨',
    '立夏',
    '小滿',
    '芒種',
    '夏至',
    '小暑',
    '大暑',
    '立秋',
    '處暑',
    '白露',
    '秋分',
    '寒露',
    '霜降',
    '立冬',
    '小雪',
    '大雪',
    '冬至',
];
/** 입춘 절기 인덱스 */
const LICHUN_INDEX = 2;
/** 절기 인덱스 → 목표 황경(deg) */
function solarTermLongitude(index) {
    (0, validation_1.assertIntegerInRange)(index, 0, 23, '절기 인덱스(index)');
    return (285 + 15 * index) % 360;
}
/**
 * 특정 연도·절기의 절입 절대 순간(UTC ms)을 구한다.
 * @param year 양력 연도 (절기가 속한 달력상 연도)
 * @param index 절기 인덱스 (0~23)
 */
function solarTermInstantMs(year, index) {
    assertSolarTermYear(year);
    const target = solarTermLongitude(index); // 인덱스 범위(0~23) 검증 포함
    const cacheKey = year * 24 + index;
    const cached = SOLAR_TERM_CACHE.get(cacheKey);
    if (cached !== undefined)
        return cached;
    // 절기가 속한 양력 월 (0-indexed): index 0(소한)→1월, index 2(입춘)→2월 …
    const month = Math.floor(index / 2);
    // 해당 월 중순을 초기 추정치로 Meeus 근사를 구한 뒤, 보정표(1800~2300)로 분 단위 오차를
    // 보정한다(범위 밖이면 보정 0 = Meeus 근사, 오차 ≈ 수 분).
    const guessMs = Date.UTC(year, month, 15, 0, 0, 0);
    const meeusMin = Math.round((0, sun_longitude_1.solveSolarLongitudeInstant)(target, guessMs) / MS_PER_MINUTE);
    const instantMs = (meeusMin + (0, solar_terms_data_1.solarTermCorrectionMinutes)(year, index)) * MS_PER_MINUTE;
    SOLAR_TERM_CACHE.set(cacheKey, instantMs);
    return instantMs;
}
/**
 * 절입 시각을 반환한다.
 * `date` 는 절입의 절대 순간(UTC 기준 Date)이다. KST 로 표기하려면
 * `date.toLocaleString('ko-KR', { timeZone: 'Asia/Seoul' })` 등을 사용한다.
 *
 * 1800~2300년은 정밀 절입표로 분 단위 정확하며, 범위 밖 연도는 Meeus 근사로
 * 폴백되어 수 분 이상(연도가 멀수록 증가)의 오차가 있을 수 있다.
 */
function getSolarTerm(year, index) {
    const ms = solarTermInstantMs(year, index);
    return {
        index,
        name: exports.SOLAR_TERM_NAMES[index],
        hanja: exports.SOLAR_TERM_NAMES_HANJA[index],
        date: new Date(ms),
    };
}
/**
 * 한 해의 24절기를 모두 반환한다 (시간 순서).
 */
function getSolarTermsOfYear(year) {
    return Array.from({ length: 24 }, (_, i) => getSolarTerm(year, i));
}
/**
 * 주어진 절대 순간(UTC ms)이 입춘 이후인지 판정하여, 사주 연도 보정에 쓸 연도를 반환한다.
 * 입춘 이전이면 year-1, 이후면 year.
 */
function sajuYearForInstant(instantMs, calendarYear) {
    (0, validation_1.assertFiniteNumber)(instantMs, '절대 순간(instantMs)');
    const lichunMs = solarTermInstantMs(calendarYear, LICHUN_INDEX);
    return instantMs < lichunMs ? calendarYear - 1 : calendarYear;
}
/**
 * 월(月)을 시작하는 절(節) 인덱스 → 절기 월 번호(인월=1 … 축월=12).
 * 입춘(2)부터 시작해 30°(약 한 달)씩 전개되며 소한(0)이 축월(12)이다.
 */
const JEOL_TO_MONTH = [
    [2, 1],
    [4, 2],
    [6, 3],
    [8, 4],
    [10, 5],
    [12, 6],
    [14, 7],
    [16, 8],
    [18, 9],
    [20, 10],
    [22, 11],
    [0, 12],
];
/**
 * 절대 순간(UTC ms)에 해당하는 절기 월 번호(1=인월 … 12=축월)를 반환한다.
 * 정밀 절입표를 기준으로, 해당 순간 직전의 절(節)이 시작한 월을 택한다.
 */
function sajuMonthForInstant(instantMs) {
    (0, validation_1.assertFiniteNumber)(instantMs, '절대 순간(instantMs)');
    const year = new Date(instantMs).getUTCFullYear();
    let bestBoundary = -Infinity;
    let month = 12; // 직전 절을 못 찾는 극단 케이스의 기본값(축월)
    // 연 경계를 넘는 절(소한·대설 등)을 포착하기 위해 전후 1년까지 본다.
    for (const yr of [year - 1, year, year + 1]) {
        for (const [index, mon] of JEOL_TO_MONTH) {
            const boundary = solarTermInstantMs(yr, index);
            if (boundary <= instantMs && boundary > bestBoundary) {
                bestBoundary = boundary;
                month = mon;
            }
        }
    }
    return month;
}

  },
  "astro/sun-longitude": function (module, exports, __require) {
"use strict";
/**
 * 태양의 겉보기 황경(apparent solar longitude)과 균시차(equation of time) 계산.
 *
 * Jean Meeus, "Astronomical Algorithms" (2nd ed.) 의 저정밀 태양 위치 공식을 사용한다.
 * 황경 정확도는 약 0.01° 수준으로, 24절기 절입 시각을 분 단위로 판정하기에 충분하다.
 *
 * 모든 시각은 UTC 기준의 절대 순간(epoch milliseconds)으로 다룬다.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.apparentSolarLongitude = apparentSolarLongitude;
exports.equationOfTimeMinutes = equationOfTimeMinutes;
exports.solveSolarLongitudeInstant = solveSolarLongitudeInstant;
const DEG2RAD = Math.PI / 180;
const RAD2DEG = 180 / Math.PI;
/** Unix epoch milliseconds(UTC) → Julian Day */
function julianDayFromMs(ms) {
    return ms / 86400000 + 2440587.5;
}
/** 0~360 범위로 정규화 */
function normalizeDegrees(deg) {
    const d = deg % 360;
    return d < 0 ? d + 360 : d;
}
function solarElements(jd) {
    const T = (jd - 2451545.0) / 36525;
    const L0 = normalizeDegrees(280.46646 + 36000.76983 * T + 0.0003032 * T * T);
    const M = 357.52911 + 35999.05029 * T - 0.0001537 * T * T;
    const e = 0.016708634 - 0.000042037 * T - 0.0000001267 * T * T;
    const Mrad = M * DEG2RAD;
    const C = (1.914602 - 0.004817 * T - 0.000014 * T * T) * Math.sin(Mrad) +
        (0.019993 - 0.000101 * T) * Math.sin(2 * Mrad) +
        0.000289 * Math.sin(3 * Mrad);
    // 평균 황도 경사 (Meeus 22.2), 분 단위 보정 포함
    const epsilon0 = 23 +
        26 / 60 +
        21.448 / 3600 -
        (46.815 / 3600) * T -
        (0.00059 / 3600) * T * T +
        (0.001813 / 3600) * T * T * T;
    return { L0, M, e, C, epsilon: epsilon0, T };
}
/**
 * 태양의 겉보기 황경(apparent geocentric longitude) (deg, 0~360).
 * 장동(nutation)·광행차(aberration)를 근사 보정한다.
 */
function apparentSolarLongitude(ms) {
    const jd = julianDayFromMs(ms);
    const { L0, C, T } = solarElements(jd);
    const trueLong = L0 + C;
    const omega = 125.04 - 1934.136 * T;
    const apparent = trueLong - 0.00569 - 0.00478 * Math.sin(omega * DEG2RAD);
    return normalizeDegrees(apparent);
}
/**
 * 균시차(Equation of Time) (분 단위).
 * 양수면 진태양시가 평균태양시보다 빠르다.
 * Meeus 28.3 공식 사용.
 */
function equationOfTimeMinutes(ms) {
    const jd = julianDayFromMs(ms);
    const { L0, M, e, epsilon } = solarElements(jd);
    const epsRad = epsilon * DEG2RAD;
    const y = Math.tan(epsRad / 2) ** 2;
    const L0rad = L0 * DEG2RAD;
    const Mrad = M * DEG2RAD;
    // E (라디안)
    const E = y * Math.sin(2 * L0rad) -
        2 * e * Math.sin(Mrad) +
        4 * e * y * Math.sin(Mrad) * Math.cos(2 * L0rad) -
        0.5 * y * y * Math.sin(4 * L0rad) -
        1.25 * e * e * Math.sin(2 * Mrad);
    // 라디안 → 도 → 분 (1도 = 4분)
    return E * RAD2DEG * 4;
}
/**
 * 태양 겉보기 황경이 targetLongitude(deg)가 되는 절대 순간(UTC ms)을 구한다.
 * @param targetLongitude 목표 황경 (0~360)
 * @param guessMs 초기 추정 순간 (UTC ms). 해당 절기가 속한 달의 중순 정도면 충분.
 */
function solveSolarLongitudeInstant(targetLongitude, guessMs) {
    let ms = guessMs;
    // 태양은 하루에 약 0.9856° 이동
    const degPerDay = 360 / 365.2422;
    for (let i = 0; i < 8; i++) {
        const current = apparentSolarLongitude(ms);
        // -180~180 범위의 각도 차이
        let diff = ((current - targetLongitude + 540) % 360) - 180;
        if (Math.abs(diff) < 1e-7)
            break;
        // diff 만큼 황경이 앞서 있으므로 시간을 diff/속도 만큼 되돌린다
        ms -= (diff / degPerDay) * 86400000;
    }
    return ms;
}

  },
  "calendar/convert": function (module, exports, __require) {
"use strict";
/**
 * 음력 ↔ 양력 변환.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.isValidSolarDate = isValidSolarDate;
exports.lunarToSolar = lunarToSolar;
exports.solarToLunar = solarToLunar;
const lunar_data_1 = __require("calendar/lunar-data");
const validation_1 = __require("validation");
const MS_PER_DAY = 86400000;
/**
 * 실재하는 양력 날짜인지 검사한다 (윤년·월별 일수 반영).
 * 예: 2024-02-31, 2024-04-31, NaN 등은 false.
 */
function isValidSolarDate(year, month, day) {
    if (!Number.isInteger(year) || !Number.isInteger(month) || !Number.isInteger(day)) {
        return false;
    }
    if (month < 1 || month > 12 || day < 1 || day > 31) {
        return false;
    }
    const d = new Date(Date.UTC(year, month - 1, day));
    return (d.getUTCFullYear() === year && d.getUTCMonth() === month - 1 && d.getUTCDate() === day);
}
/**
 * 음력을 양력으로 변환한다.
 */
function lunarToSolar(year, month, day, isLeapMonth) {
    (0, validation_1.assertIntegerInRange)(year, lunar_data_1.LUNAR_MIN_YEAR, lunar_data_1.LUNAR_MAX_YEAR, '음력 연도(year)');
    (0, validation_1.assertIntegerInRange)(month, 1, 12, '음력 월(month)');
    (0, validation_1.assertBoolean)(isLeapMonth, '윤달 여부(isLeapMonth)');
    const leapMonth = (0, lunar_data_1.getLeapMonth)(year);
    if (isLeapMonth && leapMonth !== month) {
        throw new RangeError(`${year}년에는 윤${month}월이 존재하지 않습니다.`);
    }
    const maxDay = isLeapMonth && leapMonth === month
        ? (0, lunar_data_1.getLeapMonthDays)(year)
        : (0, lunar_data_1.getLunarMonthDays)(year, month);
    (0, validation_1.assertIntegerInRange)(day, 1, maxDay, `${year}년 ${isLeapMonth ? '윤' : ''}${month}월 일자(day)`);
    let offset = 0;
    // 해당 연도 이전까지의 일수
    for (let y = lunar_data_1.LUNAR_MIN_YEAR; y < year; y++) {
        offset += (0, lunar_data_1.getLunarYearDays)(y);
    }
    // 해당 연도 내, 목표 월 직전까지의 일수
    for (let m = 1; m < month; m++) {
        offset += (0, lunar_data_1.getLunarMonthDays)(year, m);
        if (leapMonth > 0 && m === leapMonth) {
            offset += (0, lunar_data_1.getLeapMonthDays)(year);
        }
    }
    // 목표가 윤달이면, 같은 번호의 평달을 먼저 지나야 한다
    if (isLeapMonth && leapMonth === month) {
        offset += (0, lunar_data_1.getLunarMonthDays)(year, month);
    }
    offset += day - 1;
    const solar = new Date(lunar_data_1.LUNAR_BASE_UTC_MS + offset * MS_PER_DAY);
    return {
        year: solar.getUTCFullYear(),
        month: solar.getUTCMonth() + 1,
        day: solar.getUTCDate(),
    };
}
/**
 * 양력을 음력으로 변환한다. (lunarToSolar 의 역함수)
 */
function solarToLunar(year, month, day) {
    if (!isValidSolarDate(year, month, day)) {
        throw new RangeError(`유효하지 않은 양력 날짜입니다: ${year}-${month}-${day}`);
    }
    const targetUTC = Date.UTC(year, month - 1, day);
    let offset = Math.floor((targetUTC - lunar_data_1.LUNAR_BASE_UTC_MS) / MS_PER_DAY);
    if (offset < 0) {
        // 지원 하한은 음력 테이블 기준일(LUNAR_BASE_UTC_MS)에서 유도한다
        const base = new Date(lunar_data_1.LUNAR_BASE_UTC_MS);
        const baseStr = `${base.getUTCFullYear()}-${String(base.getUTCMonth() + 1).padStart(2, '0')}-${String(base.getUTCDate()).padStart(2, '0')}`;
        throw new RangeError(`음력 변환 지원 범위(양력 ${baseStr}) 이전 날짜입니다: ${year}-${month}-${day}`);
    }
    // 음력 연도 찾기
    let lunarYear = lunar_data_1.LUNAR_MIN_YEAR;
    for (; lunarYear <= lunar_data_1.LUNAR_MAX_YEAR; lunarYear++) {
        const yearDays = (0, lunar_data_1.getLunarYearDays)(lunarYear);
        if (offset < yearDays)
            break;
        offset -= yearDays;
    }
    if (lunarYear > lunar_data_1.LUNAR_MAX_YEAR) {
        throw new RangeError(`음력 변환 지원 범위(${lunar_data_1.LUNAR_MAX_YEAR}년)를 벗어났습니다: ${year}-${month}-${day}`);
    }
    // 음력 월 찾기 (평달 → 윤달 순서)
    const leapMonth = (0, lunar_data_1.getLeapMonth)(lunarYear);
    let lunarMonth = 1;
    let isLeapMonth = false;
    for (let m = 1; m <= 12; m++) {
        const monthDays = (0, lunar_data_1.getLunarMonthDays)(lunarYear, m);
        if (offset < monthDays) {
            lunarMonth = m;
            isLeapMonth = false;
            break;
        }
        offset -= monthDays;
        if (leapMonth > 0 && m === leapMonth) {
            const leapDays = (0, lunar_data_1.getLeapMonthDays)(lunarYear);
            if (offset < leapDays) {
                lunarMonth = m;
                isLeapMonth = true;
                break;
            }
            offset -= leapDays;
        }
    }
    return {
        year: lunarYear,
        month: lunarMonth,
        day: offset + 1,
        isLeapMonth,
    };
}

  },
  "calendar/lunar-data": function (module, exports, __require) {
"use strict";
/**
 * 자동 생성 파일 — 직접 수정하지 마세요.
 * 생성기: tools/build-lunar-kasi.mjs
 *
 * 음력 데이터 테이블 및 기본 조회 함수.
 * 1391~2049년: 한국천문연구원(KASI) 음양력 API 기준.
 * 2050~2100년: 천문 계산(6tail) 기준(KASI 미제공 구간).
 *
 * 각 연도는 16비트 패킹: 상위 12비트(0x8000~0x10)는 1~12월의 대(30일)/소(29일) 여부,
 * 하위 4비트(0xf)는 윤달 위치(0=없음), 0x10000 비트는 윤달의 대소.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.LUNAR_BASE_UTC_MS = exports.LUNAR_MAX_YEAR = exports.LUNAR_MIN_YEAR = void 0;
exports.getLeapMonth = getLeapMonth;
exports.getLeapMonthDays = getLeapMonthDays;
exports.getLunarMonthDays = getLunarMonthDays;
exports.getLunarYearDays = getLunarYearDays;
const validation_1 = __require("validation");
const LUNAR_DATA = [
    0x06530, 0x16a9c, 0x05aa0, 0x0ab50, 0x12b58, 0x02b60, 0x0a370, 0x052e5, 0x0d160, 0x0e4b0, 0x15523,
    0x0daa0, 0x15b4b, 0x056d0, 0x02ae0, 0x1a1d7, 0x0a2d0, 0x0d150, 0x1c954, 0x0b520, 0x1b68c, 0x0ada0,
    0x055d0, 0x125b9, 0x045b0, 0x0a2b0, 0x1a2b5, 0x0a950, 0x0b520, 0x16aa1, 0x0ab60, 0x155ac, 0x04b70,
    0x04570, 0x15177, 0x052b0, 0x06950, 0x16954, 0x05aa0, 0x1ab4c, 0x0a6e0, 0x04ae0, 0x1a4e8, 0x0a560,
    0x0d2a0, 0x0eaa6, 0x0d550, 0x056a0, 0x195a2, 0x095d0, 0x14adb, 0x049b0, 0x0a4d0, 0x1d0d7, 0x0b2a0,
    0x0b550, 0x06d53, 0x02da0, 0x095b0, 0x11571, 0x049b0, 0x1a479, 0x064b0, 0x06a90, 0x1aaa6, 0x06b50,
    0x02b60, 0x0aae2, 0x09370, 0x1496b, 0x0c960, 0x0e4b0, 0x16927, 0x0daa0, 0x05ad0, 0x116d3, 0x026e0,
    0x092e0, 0x192d2, 0x0c950, 0x1d459, 0x0b4a0, 0x0b690, 0x155a6, 0x055b0, 0x025d0, 0x0a5b2, 0x092b0,
    0x1a93a, 0x06950, 0x074a0, 0x1b4a8, 0x0ab60, 0x053b0, 0x02b74, 0x02570, 0x052b0, 0x152b1, 0x06950,
    0x16a59, 0x05aa0, 0x0ab50, 0x146d5, 0x04ae0, 0x0a570, 0x144e3, 0x0d2a0, 0x1d94b, 0x0b550, 0x056a0,
    0x195a7, 0x095d0, 0x04ae0, 0x0a9b4, 0x0a4d0, 0x0d250, 0x1aaa1, 0x0b550, 0x15659, 0x02da0, 0x095b0,
    0x14375, 0x04970, 0x0a4b0, 0x1a4b4, 0x06a90, 0x1ad4c, 0x05b50, 0x02b60, 0x194e8, 0x092f0, 0x04970,
    0x06964, 0x0d4a0, 0x1ea4c, 0x0d690, 0x056d0, 0x12b5a, 0x026e0, 0x092e0, 0x0cad6, 0x0c950, 0x0d4a0,
    0x1b4a2, 0x0b590, 0x156cc, 0x055b0, 0x025d0, 0x191b7, 0x092b0, 0x0a950, 0x1b155, 0x06ca0, 0x0ad50,
    0x12b61, 0x04bb0, 0x12579, 0x02570, 0x052b0, 0x0aaa6, 0x0e950, 0x06aa0, 0x19aa3, 0x0ab50, 0x14b5b,
    0x04ae0, 0x0a570, 0x150d7, 0x0d260, 0x0d950, 0x15555, 0x056a0, 0x096d0, 0x115d2, 0x04ae0, 0x1a4ba,
    0x0a4d0, 0x0d250, 0x1d296, 0x0b550, 0x035a0, 0x0aba2, 0x095b0, 0x149bc, 0x04970, 0x0a4b0, 0x0b2b8,
    0x06a50, 0x06d40, 0x1ab54, 0x02b60, 0x09370, 0x052f2, 0x04970, 0x064e9, 0x0d4a0, 0x0ea50, 0x16a96,
    0x056d0, 0x02b60, 0x185e3, 0x092e0, 0x0c97b, 0x0a950, 0x0d4a0, 0x0daa8, 0x0b550, 0x056b0, 0x02db4,
    0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0b4d9, 0x06aa0, 0x0ad50, 0x05756, 0x04bb0, 0x025b0, 0x14573,
    0x052b0, 0x1a94b, 0x0e950, 0x06aa0, 0x0ada8, 0x09b50, 0x04b60, 0x0aae4, 0x0a4f0, 0x05260, 0x1d262,
    0x0d550, 0x15a9a, 0x056a0, 0x096d0, 0x149d6, 0x049e0, 0x0a4d0, 0x0d4d4, 0x0d250, 0x0d53b, 0x0b540,
    0x0b5a0, 0x195a8, 0x095b0, 0x049b0, 0x0a974, 0x0a4b0, 0x0aa50, 0x0ea51, 0x06d40, 0x0adbb, 0x02b60,
    0x09370, 0x04af6, 0x04970, 0x064b0, 0x074a3, 0x0da50, 0x06b5b, 0x056d0, 0x02ae0, 0x093e7, 0x092e0,
    0x0c960, 0x1d155, 0x0d4a0, 0x0da50, 0x15553, 0x056a0, 0x0a7a7, 0x0a5d0, 0x092d0, 0x0aab6, 0x0a950,
    0x0b4a0, 0x0baa4, 0x0ad50, 0x055a0, 0x18ba2, 0x0a5b0, 0x05377, 0x052b0, 0x06930, 0x17155, 0x06aa0,
    0x0ad50, 0x05b53, 0x04b60, 0x0a5e8, 0x0a4e0, 0x0d260, 0x0ea66, 0x0d520, 0x0daa0, 0x166a4, 0x056d0,
    0x04ae0, 0x0a9d3, 0x0a4d0, 0x0d2b7, 0x0b250, 0x0d520, 0x1d545, 0x0b5a0, 0x055d0, 0x055b3, 0x049b0,
    0x06577, 0x0a4b0, 0x0aa50, 0x0b656, 0x06d20, 0x0ada0, 0x05b64, 0x09370, 0x04970, 0x06973, 0x064d0,
    0x06aa7, 0x0da50, 0x05aa0, 0x0aec5, 0x0aae0, 0x092e0, 0x0d2e3, 0x0c960, 0x1d458, 0x0d4a0, 0x0d550,
    0x15956, 0x056a0, 0x0a6d0, 0x055d4, 0x052d0, 0x0a950, 0x1c953, 0x0b4a0, 0x1b4a7, 0x0ad50, 0x055a0,
    0x1a3a5, 0x0a5b0, 0x052b0, 0x0b173, 0x06930, 0x06ab9, 0x06aa0, 0x0ab50, 0x04f56, 0x04b60, 0x0a570,
    0x052e4, 0x0d160, 0x0e930, 0x07523, 0x0daa0, 0x15aa7, 0x056d0, 0x04ae0, 0x1a1d5, 0x0a2d0, 0x0d150,
    0x0da54, 0x0b520, 0x0d6a9, 0x0ada0, 0x055d0, 0x129b6, 0x045b0, 0x0a2b0, 0x0b2b5, 0x0a950, 0x0b520,
    0x1ab22, 0x0ad60, 0x15567, 0x05370, 0x04570, 0x06575, 0x052b0, 0x06950, 0x07953, 0x05aa0, 0x0ab6a,
    0x0a6d0, 0x04ae0, 0x0a6e6, 0x0a560, 0x0d2a0, 0x0eaa5, 0x0d550, 0x05aa0, 0x0b6a3, 0x0a6d0, 0x04bd7,
    0x04ab0, 0x0a8d0, 0x0d555, 0x0b2a0, 0x0b550, 0x05d54, 0x04da0, 0x095d0, 0x05572, 0x049b0, 0x0a976,
    0x064b0, 0x06a90, 0x0baa4, 0x06b50, 0x02ba0, 0x0ab62, 0x09370, 0x052e6, 0x0d160, 0x0e4b0, 0x06d25,
    0x0da90, 0x05b50, 0x036d3, 0x02ae0, 0x0a2e0, 0x0e2d2, 0x0c950, 0x0d556, 0x0b520, 0x0b690, 0x05da4,
    0x055d0, 0x025d0, 0x0a5b3, 0x0a2b0, 0x1a8b7, 0x0a950, 0x0b4a0, 0x1b2a5, 0x0ad50, 0x055b0, 0x02b74,
    0x02570, 0x052f9, 0x052b0, 0x06950, 0x06d56, 0x05aa0, 0x0ab50, 0x056d4, 0x04ae0, 0x0a570, 0x14563,
    0x0d2a0, 0x1e8a7, 0x0d550, 0x05aa0, 0x0ada5, 0x095d0, 0x04ae0, 0x0aab4, 0x0a4d0, 0x0d2b8, 0x0b290,
    0x0b550, 0x05757, 0x02da0, 0x095d0, 0x04d75, 0x049b0, 0x0a4b0, 0x1a4b3, 0x06a90, 0x0ad98, 0x06b50,
    0x02b60, 0x19365, 0x09370, 0x04970, 0x06964, 0x0e4a0, 0x0ea6a, 0x0da90, 0x05ad0, 0x12ad6, 0x02ae0,
    0x092e0, 0x0cad5, 0x0c950, 0x0d4a0, 0x1d4a3, 0x0b690, 0x057a7, 0x055b0, 0x025d0, 0x095b5, 0x092b0,
    0x0a950, 0x0d954, 0x0b4a0, 0x0b550, 0x06d52, 0x055b0, 0x02776, 0x02570, 0x052b0, 0x0aaa5, 0x0e950,
    0x06aa0, 0x0baa3, 0x0ab50, 0x04bd8, 0x04ae0, 0x0a570, 0x054d5, 0x0d260, 0x0d950, 0x16554, 0x056a0,
    0x09ad0, 0x055d2, 0x04ae0, 0x0a5b6, 0x0a4d0, 0x0d250, 0x0da95, 0x0b550, 0x056a0, 0x0ada2, 0x095d0,
    0x04bb7, 0x049b0, 0x0a4b0, 0x0b4b5, 0x06a90, 0x0ad40, 0x0bb54, 0x02b60, 0x095b0, 0x05372, 0x04970,
    0x06566, 0x0e4a0, 0x0ea50, 0x16a95, 0x05b50, 0x02b60, 0x18ae3, 0x092e0, 0x1c8d7, 0x0c950, 0x0d4a0,
    0x1d8a6, 0x0b690, 0x056d0, 0x125b4, 0x025d0, 0x092d0, 0x0d2b2, 0x0a950, 0x0d557, 0x0b4a0, 0x0b550,
    0x15555, 0x04db0, 0x025b0, 0x18573, 0x052b0, 0x0a9b8, 0x06950, 0x06aa0, 0x0aea6, 0x0ab50, 0x04b60,
    0x0aae4, 0x0a570, 0x05270, 0x07263, 0x0d950, 0x06b57, 0x056a0, 0x09ad0, 0x04dd5, 0x04ae0, 0x0a4e0,
    0x0d4d4, 0x0d250, 0x0d598, 0x0b540, 0x0d6a0, 0x195a6, 0x095b0, 0x049b0, 0x0a9b4, 0x0a4b0, 0x0b27a,
    0x06a50, 0x06d40, 0x0b756, 0x02b60, 0x095b0, 0x04b75, 0x04970, 0x064b0, 0x074a3, 0x0ea50, 0x06d98,
    0x05ad0, 0x02b60, 0x096e5, 0x092e0, 0x0c960, 0x0e954, 0x0d4a0, 0x0da50, 0x07552, 0x056c0, 0x0abb7,
    0x025d0, 0x092d0, 0x0cab5, 0x0a950, 0x0b4a0, 0x1b4a3, 0x0b550, 0x055d9, 0x04ba0, 0x0a5b0, 0x05575,
    0x052b0, 0x0a950, 0x0b954, 0x06aa0, 0x0ad50, 0x06b52, 0x04b60, 0x0a6e6, 0x0a570, 0x05270, 0x06a65,
    0x0d930, 0x05aa0, 0x0b6a3, 0x096d0, 0x04afb, 0x04ae0, 0x0a4d0, 0x1d0d6, 0x0d250, 0x0d520, 0x0dd45,
    0x0b6a0, 0x096d0, 0x055b2, 0x049b0, 0x0a577, 0x0a4b0, 0x0b250, 0x1b255, 0x06d40, 0x0ada0, 0x14b63,
    0x09370, 0x049f8, 0x04970, 0x064b0, 0x168a6, 0x0ea50, 0x06b20, 0x1a6c4, 0x0aae0, 0x092e0, 0x0d2e3,
    0x0c960, 0x0d557, 0x0d4a0, 0x0da50, 0x05d55, 0x056a0, 0x0a6d0, 0x055d4, 0x052d0, 0x0a9b8, 0x0a950,
    0x0b4a0, 0x0b6a6, 0x0ad50, 0x055a0, 0x0aba4, 0x0a5b0, 0x052b0, 0x0b273, 0x06930, 0x07337, 0x06aa0,
    0x0ad50, 0x14b55, 0x04b60, 0x0a570, 0x054e4, 0x0d160, 0x0e968, 0x0d520, 0x0daa0, 0x16aa6, 0x056d0,
    0x04ae0, 0x0a9d4, 0x0a2d0, 0x0d150, 0x0f252, 0x0d520,
];
/** 지원하는 최소/최대 음력 연도 */
exports.LUNAR_MIN_YEAR = 1391;
exports.LUNAR_MAX_YEAR = exports.LUNAR_MIN_YEAR + LUNAR_DATA.length - 1;
/** 음력 데이터 기준일 (음력 1391-01-01 = 양력 1391-02-13, UTC ms) */
exports.LUNAR_BASE_UTC_MS = Date.UTC(1391, 1, 13);
function assertYear(year) {
    (0, validation_1.assertIntegerInRange)(year, exports.LUNAR_MIN_YEAR, exports.LUNAR_MAX_YEAR, '음력 연도(year)');
}
/** 음력 연도의 윤달 위치 (0이면 윤달 없음) */
function getLeapMonth(year) {
    assertYear(year);
    return LUNAR_DATA[year - exports.LUNAR_MIN_YEAR] & 0xf;
}
/** 음력 연도의 윤달 일수 (윤달 없으면 0) */
function getLeapMonthDays(year) {
    assertYear(year);
    const data = LUNAR_DATA[year - exports.LUNAR_MIN_YEAR];
    if ((data & 0xf) === 0)
        return 0;
    return data & 0x10000 ? 30 : 29;
}
/** 음력 특정 월(평달)의 일수 */
function getLunarMonthDays(year, month) {
    assertYear(year);
    (0, validation_1.assertIntegerInRange)(month, 1, 12, '음력 월(month)');
    return LUNAR_DATA[year - exports.LUNAR_MIN_YEAR] & (0x10000 >> month) ? 30 : 29;
}
/** 음력 연도의 총 일수 */
function getLunarYearDays(year) {
    assertYear(year);
    let sum = 348; // 12 평달의 기본 일수 (29*12)
    for (let i = 0x8000; i > 0x8; i >>= 1) {
        sum += LUNAR_DATA[year - exports.LUNAR_MIN_YEAR] & i ? 1 : 0;
    }
    return sum + getLeapMonthDays(year);
}

  },
  "constants": function (module, exports, __require) {
"use strict";
/**
 * 만세력 계산에 사용되는 상수 정의
 * Constants for Manseryeok / Saju calculation
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DAY_PILLAR_ANCHOR = exports.TEN_GOD_HANJA = exports.ELEMENT_CONTROLS = exports.ELEMENT_GENERATES = exports.MONTH_BRANCHES = exports.BRANCH_MAIN_STEM = exports.BRANCH_ELEMENTS = exports.STEM_ELEMENTS = exports.FIVE_ELEMENTS = exports.YIN_YANG = exports.EARTHLY_BRANCHES_HANJA = exports.EARTHLY_BRANCHES = exports.HEAVENLY_STEMS_HANJA = exports.HEAVENLY_STEMS = void 0;
// ===== 천간 (Heavenly Stems) =====
/** 천간 (한글) */
exports.HEAVENLY_STEMS = ['갑', '을', '병', '정', '무', '기', '경', '신', '임', '계'];
/** 천간 (한자) */
exports.HEAVENLY_STEMS_HANJA = [
    '甲',
    '乙',
    '丙',
    '丁',
    '戊',
    '己',
    '庚',
    '辛',
    '壬',
    '癸',
];
// ===== 지지 (Earthly Branches) =====
/** 지지 (한글) */
exports.EARTHLY_BRANCHES = [
    '자',
    '축',
    '인',
    '묘',
    '진',
    '사',
    '오',
    '미',
    '신',
    '유',
    '술',
    '해',
];
/** 지지 (한자) */
exports.EARTHLY_BRANCHES_HANJA = [
    '子',
    '丑',
    '寅',
    '卯',
    '辰',
    '巳',
    '午',
    '未',
    '申',
    '酉',
    '戌',
    '亥',
];
// ===== 음양오행 =====
/** 음양 (Yin/Yang) */
exports.YIN_YANG = ['양', '음'];
/** 오행 (Five Elements) */
exports.FIVE_ELEMENTS = ['목', '화', '토', '금', '수'];
/** 천간의 오행 (인덱스 기준: 갑을=목, 병정=화, 무기=토, 경신=금, 임계=수) */
exports.STEM_ELEMENTS = [
    '목',
    '목',
    '화',
    '화',
    '토',
    '토',
    '금',
    '금',
    '수',
    '수',
];
/** 지지의 오행 (인덱스 기준) */
exports.BRANCH_ELEMENTS = [
    '수', // 자
    '토', // 축
    '목', // 인
    '목', // 묘
    '토', // 진
    '화', // 사
    '화', // 오
    '토', // 미
    '금', // 신
    '금', // 유
    '토', // 술
    '수', // 해
];
// ===== 지장간 본기 =====
/** 지지의 본기(정기) 천간 */
exports.BRANCH_MAIN_STEM = {
    자: '계',
    축: '기',
    인: '갑',
    묘: '을',
    진: '무',
    사: '병',
    오: '정',
    미: '기',
    신: '경',
    유: '신',
    술: '무',
    해: '임',
};
// ===== 월지 매핑 (절기 월 → 지지) =====
/**
 * 절기 기준 월(1=인월 … 12=축월)에 대응하는 지지.
 * 인월(1)부터 시작하여 자월(11), 축월(12)로 끝난다.
 */
exports.MONTH_BRANCHES = {
    1: '인',
    2: '묘',
    3: '진',
    4: '사',
    5: '오',
    6: '미',
    7: '신',
    8: '유',
    9: '술',
    10: '해',
    11: '자',
    12: '축',
};
// ===== 오행 상생·상극 =====
/** 오행 상생: A 가 생하는 오행 (목→화→토→금→수→목) */
exports.ELEMENT_GENERATES = {
    목: '화',
    화: '토',
    토: '금',
    금: '수',
    수: '목',
};
/** 오행 상극: A 가 극하는 오행 (목→토→수→화→금→목) */
exports.ELEMENT_CONTROLS = {
    목: '토',
    토: '수',
    수: '화',
    화: '금',
    금: '목',
};
// ===== 십신 (Ten Gods) =====
/** 십신 한자 표기 */
exports.TEN_GOD_HANJA = {
    비견: '比肩',
    겁재: '劫財',
    식신: '食神',
    상관: '傷官',
    편재: '偏財',
    정재: '正財',
    편관: '偏官',
    정관: '正官',
    편인: '偏印',
    정인: '正印',
};
// ===== 일주 기준일 (60갑자 anchor) =====
/**
 * 일주 계산 기준일: 1992-10-24 (KST) = 계유일.
 * 계유 = 60갑자에서 (천간 계=9, 지지 유=9) → 인덱스 9.
 */
exports.DAY_PILLAR_ANCHOR = {
    year: 1992,
    month: 10,
    day: 24,
    ganjiIndex: 9,
};

  },
  "elements": function (module, exports, __require) {
"use strict";
/**
 * 천간·지지의 음양·오행 조회 함수 (공개 API).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getHeavenlyStemYinYang = getHeavenlyStemYinYang;
exports.getHeavenlyStemElement = getHeavenlyStemElement;
exports.getEarthlyBranchYinYang = getEarthlyBranchYinYang;
exports.getEarthlyBranchElement = getEarthlyBranchElement;
const constants_1 = __require("constants");
const validation_1 = __require("validation");
/** 천간의 음양 (갑·병·무·경·임 = 양) */
function getHeavenlyStemYinYang(stem) {
    (0, validation_1.assertHeavenlyStem)(stem);
    return constants_1.HEAVENLY_STEMS.indexOf(stem) % 2 === 0 ? '양' : '음';
}
/** 천간의 오행 */
function getHeavenlyStemElement(stem) {
    (0, validation_1.assertHeavenlyStem)(stem);
    return constants_1.STEM_ELEMENTS[constants_1.HEAVENLY_STEMS.indexOf(stem)];
}
/** 지지의 음양 (자·인·진·오·신·술 = 양) */
function getEarthlyBranchYinYang(branch) {
    (0, validation_1.assertEarthlyBranch)(branch);
    return constants_1.EARTHLY_BRANCHES.indexOf(branch) % 2 === 0 ? '양' : '음';
}
/** 지지의 오행 */
function getEarthlyBranchElement(branch) {
    (0, validation_1.assertEarthlyBranch)(branch);
    return constants_1.BRANCH_ELEMENTS[constants_1.EARTHLY_BRANCHES.indexOf(branch)];
}

  },
  "features/luck-pillars": function (module, exports, __require) {
"use strict";
/**
 * 대운(大運) 계산.
 *
 * - 순행/역행: 연간(年干)의 음양과 성별로 결정한다.
 *   양남·음녀 → 순행, 음남·양녀 → 역행.
 * - 대운 간지: 월주(月柱)에서 시작해 순행이면 다음 간지, 역행이면 이전 간지로 전개.
 * - 대운수(시작 나이): 출생에서 다음(순행)/이전(역행) 절(節)까지의 일수를 3으로 나눈 값.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getLuckPillars = getLuckPillars;
const constants_1 = __require("constants");
const ganji_1 = __require("ganji");
const solar_terms_1 = __require("astro/solar-terms");
const validation_1 = __require("validation");
const MS_PER_DAY = 86400000;
/** 월(月)을 시작하는 절(節) = 짝수 인덱스 절기 */
const JEOL_INDICES = [0, 2, 4, 6, 8, 10, 12, 14, 16, 18, 20, 22];
/** 출생 순간 주변의 모든 절(節) 절입 순간(UTC ms)을 시간순으로 수집 */
function collectJeolInstants(birthYear) {
    const result = [];
    for (let y = birthYear - 1; y <= birthYear + 1; y++) {
        for (const idx of JEOL_INDICES) {
            result.push((0, solar_terms_1.solarTermInstantMs)(y, idx));
        }
    }
    return result.sort((a, b) => a - b);
}
/**
 * 대운 정보를 계산한다.
 */
function getLuckPillars(params) {
    const { instantUTCms, birthYear, monthPillar, sajuYearStemIndex, gender, count = 10 } = params;
    (0, validation_1.assertFiniteNumber)(instantUTCms, '출생 절대 순간(instantUTCms)');
    (0, validation_1.assertIntegerInRange)(birthYear, 101, 9998, '입력 양력 연도(birthYear)');
    (0, validation_1.assertPillar)(monthPillar, '월주(monthPillar)');
    (0, validation_1.assertIntegerInRange)(sajuYearStemIndex, 0, 9, '사주 연간 인덱스(sajuYearStemIndex)');
    (0, validation_1.assertGender)(gender);
    (0, validation_1.assertIntegerInRange)(count, 1, 120, '대운 개수(count)');
    const yangYear = sajuYearStemIndex % 2 === 0;
    const male = gender === 'male';
    const forward = (yangYear && male) || (!yangYear && !male);
    // 대운수 계산: 출생 ~ 인접 절 사이 일수 / 3 (3일 = 1년)
    const jeols = collectJeolInstants(birthYear);
    let days;
    if (forward) {
        const next = jeols.find((ms) => ms > instantUTCms);
        days = next ? (next - instantUTCms) / MS_PER_DAY : 0;
    }
    else {
        const prev = [...jeols].reverse().find((ms) => ms <= instantUTCms);
        days = prev ? (instantUTCms - prev) / MS_PER_DAY : 0;
    }
    const startAge = Math.max(1, Math.round(days / 3));
    // 세부 대운수: 3일=1년, 1일=4개월, 1개월=30일 환산으로 잔여를 보존한다.
    // 반올림으로 일=30/월=12가 되는 경계는 상위 단위로 올림(carry) 처리한다.
    let startYears = Math.floor(days / 3);
    const remMonths = (days - startYears * 3) * 4;
    let startMonths = Math.floor(remMonths);
    let startDays = Math.round((remMonths - startMonths) * 30);
    if (startDays >= 30) {
        startDays -= 30;
        startMonths += 1;
    }
    if (startMonths >= 12) {
        startMonths -= 12;
        startYears += 1;
    }
    // 월주에서 시작해 순행/역행으로 전개
    const monthGanji = (0, ganji_1.ganjiIndexOf)(constants_1.HEAVENLY_STEMS.indexOf(monthPillar.heavenlyStem), constants_1.EARTHLY_BRANCHES.indexOf(monthPillar.earthlyBranch));
    const pillars = [];
    for (let i = 0; i < count; i++) {
        const step = i + 1;
        const ganji = forward
            ? (monthGanji + step) % 60
            : ((monthGanji - step) % 60 + 60) % 60;
        const pillar = (0, ganji_1.pillarFromGanji)(ganji);
        pillars.push({
            age: startAge + i * 10,
            pillar,
            korean: `${pillar.heavenlyStem}${pillar.earthlyBranch}`,
        });
    }
    return { forward, startAge, startYears, startMonths, startDays, pillars };
}

  },
  "features/ten-gods": function (module, exports, __require) {
"use strict";
/**
 * 십신(十神) 계산.
 *
 * 일간(日干)을 기준으로 다른 천간/지지(지장간 본기)와의 오행 생극 + 음양 관계로
 * 비견·겁재·식신·상관·편재·정재·편관·정관·편인·정인을 산출한다.
 *
 * 규칙: 같은 음양이면 편(偏)계열(비견·식신·편재·편관·편인),
 *       다른 음양이면 정(正)계열(겁재·상관·정재·정관·정인).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getTenGod = getTenGod;
exports.getBranchTenGod = getBranchTenGod;
exports.getTenGodChart = getTenGodChart;
const constants_1 = __require("constants");
const elements_1 = __require("elements");
const validation_1 = __require("validation");
/**
 * 일간 기준 어떤 천간의 십신을 구한다.
 */
function getTenGod(dayMaster, target) {
    const dayEl = (0, elements_1.getHeavenlyStemElement)(dayMaster);
    const targetEl = (0, elements_1.getHeavenlyStemElement)(target);
    const sameYinYang = (0, elements_1.getHeavenlyStemYinYang)(dayMaster) === (0, elements_1.getHeavenlyStemYinYang)(target);
    if (targetEl === dayEl) {
        return sameYinYang ? '비견' : '겁재';
    }
    if (constants_1.ELEMENT_GENERATES[dayEl] === targetEl) {
        return sameYinYang ? '식신' : '상관';
    }
    if (constants_1.ELEMENT_CONTROLS[dayEl] === targetEl) {
        return sameYinYang ? '편재' : '정재';
    }
    if (constants_1.ELEMENT_CONTROLS[targetEl] === dayEl) {
        return sameYinYang ? '편관' : '정관';
    }
    // 나머지: target 이 일간을 생함 (인성)
    return sameYinYang ? '편인' : '정인';
}
/**
 * 일간 기준 어떤 지지의 십신을 구한다 (지장간 본기 기준).
 */
function getBranchTenGod(dayMaster, branch) {
    (0, validation_1.assertEarthlyBranch)(branch);
    return getTenGod(dayMaster, constants_1.BRANCH_MAIN_STEM[branch]);
}
/**
 * 사주팔자 전체의 십신 차트를 계산한다.
 */
function getTenGodChart(pillars) {
    const dayMaster = pillars.day.heavenlyStem;
    return {
        year: {
            stem: getTenGod(dayMaster, pillars.year.heavenlyStem),
            branch: getBranchTenGod(dayMaster, pillars.year.earthlyBranch),
        },
        month: {
            stem: getTenGod(dayMaster, pillars.month.heavenlyStem),
            branch: getBranchTenGod(dayMaster, pillars.month.earthlyBranch),
        },
        day: {
            stem: '일간',
            branch: getBranchTenGod(dayMaster, pillars.day.earthlyBranch),
        },
        hour: {
            stem: getTenGod(dayMaster, pillars.hour.heavenlyStem),
            branch: getBranchTenGod(dayMaster, pillars.hour.earthlyBranch),
        },
    };
}

  },
  "features/void-branches": function (module, exports, __require) {
"use strict";
/**
 * 공망(空亡) 계산.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.getVoidBranches = getVoidBranches;
const constants_1 = __require("constants");
const ganji_1 = __require("ganji");
const validation_1 = __require("validation");
/**
 * 일주 기준 공망(空亡) 지지 2개를 반환한다.
 */
function getVoidBranches(dayStem, dayBranch) {
    (0, validation_1.assertHeavenlyStem)(dayStem, '일간(dayStem)');
    (0, validation_1.assertEarthlyBranch)(dayBranch, '일지(dayBranch)');
    const dayGanji = (0, ganji_1.ganjiIndexOf)(constants_1.HEAVENLY_STEMS.indexOf(dayStem), constants_1.EARTHLY_BRANCHES.indexOf(dayBranch));
    // 순(旬)의 첫 간지 (갑으로 시작) 의 지지
    const xunStartBranch = (dayGanji - (dayGanji % 10)) % 12;
    return [
        constants_1.EARTHLY_BRANCHES[(xunStartBranch + 10) % 12],
        constants_1.EARTHLY_BRANCHES[(xunStartBranch + 11) % 12],
    ];
}

  },
  "ganji": function (module, exports, __require) {
"use strict";
/**
 * 60갑자(六十甲子) 인덱스 산술.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.ganjiIndexOf = ganjiIndexOf;
exports.pillarFromGanji = pillarFromGanji;
const constants_1 = __require("constants");
/**
 * 천간/지지 인덱스 → 60갑자 인덱스 (0=갑자 … 59=계해).
 * 60갑자는 천간(10)·지지(12)가 함께 순환하므로 두 인덱스의 홀짝이 같은 조합만 실재한다.
 * 실재하지 않는 조합(예: 갑축)은 RangeError.
 */
function ganjiIndexOf(stemIndex, branchIndex) {
    if ((stemIndex - branchIndex) % 2 !== 0) {
        throw new RangeError(`존재하지 않는 천간·지지 조합입니다: ${constants_1.HEAVENLY_STEMS[stemIndex]}${constants_1.EARTHLY_BRANCHES[branchIndex]}`);
    }
    return (((6 * stemIndex - 5 * branchIndex) % 60) + 60) % 60;
}
/** 60갑자 인덱스 → 기둥 */
function pillarFromGanji(ganjiIndex) {
    return {
        heavenlyStem: constants_1.HEAVENLY_STEMS[ganjiIndex % 10],
        earthlyBranch: constants_1.EARTHLY_BRANCHES[ganjiIndex % 12],
    };
}

  },
  "index": function (module, exports, __require) {
"use strict";
/**
 * 만세력(萬歲曆) 계산 라이브러리
 * Korean Saju (Four Pillars) and Manseryeok calculation library
 *
 * @author Yoohyojun
 * @license MIT
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_LONGITUDE = exports.getLuckPillars = exports.getVoidBranches = exports.getTenGodChart = exports.getBranchTenGod = exports.getTenGod = exports.equationOfTimeMinutes = exports.apparentSolarLongitude = exports.SOLAR_TERM_NAMES_HANJA = exports.SOLAR_TERM_NAMES = exports.getSolarTermsOfYear = exports.getSolarTerm = exports.LUNAR_MAX_YEAR = exports.LUNAR_MIN_YEAR = exports.isValidSolarDate = exports.solarToLunar = exports.lunarToSolar = exports.getEarthlyBranchElement = exports.getEarthlyBranchYinYang = exports.getHeavenlyStemElement = exports.getHeavenlyStemYinYang = exports.TEN_GOD_HANJA = exports.FIVE_ELEMENTS = exports.YIN_YANG = exports.EARTHLY_BRANCHES_HANJA = exports.EARTHLY_BRANCHES = exports.HEAVENLY_STEMS_HANJA = exports.HEAVENLY_STEMS = void 0;
exports.calculateFourPillars = calculateFourPillars;
exports.fourPillarsToString = fourPillarsToString;
const constants_1 = __require("constants");
const elements_1 = __require("elements");
const convert_1 = __require("calendar/convert");
const lunar_data_1 = __require("calendar/lunar-data");
const solar_terms_data_1 = __require("astro/solar-terms-data");
const true_solar_time_1 = __require("time/true-solar-time");
const pillars_1 = __require("pillars");
const ten_gods_1 = __require("features/ten-gods");
const void_branches_1 = __require("features/void-branches");
const luck_pillars_1 = __require("features/luck-pillars");
const validation_1 = __require("validation");
// ===== 공개 re-export =====
var constants_2 = __require("constants");
Object.defineProperty(exports, "HEAVENLY_STEMS", { enumerable: true, get: function () { return constants_2.HEAVENLY_STEMS; } });
Object.defineProperty(exports, "HEAVENLY_STEMS_HANJA", { enumerable: true, get: function () { return constants_2.HEAVENLY_STEMS_HANJA; } });
Object.defineProperty(exports, "EARTHLY_BRANCHES", { enumerable: true, get: function () { return constants_2.EARTHLY_BRANCHES; } });
Object.defineProperty(exports, "EARTHLY_BRANCHES_HANJA", { enumerable: true, get: function () { return constants_2.EARTHLY_BRANCHES_HANJA; } });
Object.defineProperty(exports, "YIN_YANG", { enumerable: true, get: function () { return constants_2.YIN_YANG; } });
Object.defineProperty(exports, "FIVE_ELEMENTS", { enumerable: true, get: function () { return constants_2.FIVE_ELEMENTS; } });
Object.defineProperty(exports, "TEN_GOD_HANJA", { enumerable: true, get: function () { return constants_2.TEN_GOD_HANJA; } });
var elements_2 = __require("elements");
Object.defineProperty(exports, "getHeavenlyStemYinYang", { enumerable: true, get: function () { return elements_2.getHeavenlyStemYinYang; } });
Object.defineProperty(exports, "getHeavenlyStemElement", { enumerable: true, get: function () { return elements_2.getHeavenlyStemElement; } });
Object.defineProperty(exports, "getEarthlyBranchYinYang", { enumerable: true, get: function () { return elements_2.getEarthlyBranchYinYang; } });
Object.defineProperty(exports, "getEarthlyBranchElement", { enumerable: true, get: function () { return elements_2.getEarthlyBranchElement; } });
var convert_2 = __require("calendar/convert");
Object.defineProperty(exports, "lunarToSolar", { enumerable: true, get: function () { return convert_2.lunarToSolar; } });
Object.defineProperty(exports, "solarToLunar", { enumerable: true, get: function () { return convert_2.solarToLunar; } });
Object.defineProperty(exports, "isValidSolarDate", { enumerable: true, get: function () { return convert_2.isValidSolarDate; } });
var lunar_data_2 = __require("calendar/lunar-data");
Object.defineProperty(exports, "LUNAR_MIN_YEAR", { enumerable: true, get: function () { return lunar_data_2.LUNAR_MIN_YEAR; } });
Object.defineProperty(exports, "LUNAR_MAX_YEAR", { enumerable: true, get: function () { return lunar_data_2.LUNAR_MAX_YEAR; } });
var solar_terms_1 = __require("astro/solar-terms");
Object.defineProperty(exports, "getSolarTerm", { enumerable: true, get: function () { return solar_terms_1.getSolarTerm; } });
Object.defineProperty(exports, "getSolarTermsOfYear", { enumerable: true, get: function () { return solar_terms_1.getSolarTermsOfYear; } });
Object.defineProperty(exports, "SOLAR_TERM_NAMES", { enumerable: true, get: function () { return solar_terms_1.SOLAR_TERM_NAMES; } });
Object.defineProperty(exports, "SOLAR_TERM_NAMES_HANJA", { enumerable: true, get: function () { return solar_terms_1.SOLAR_TERM_NAMES_HANJA; } });
var sun_longitude_1 = __require("astro/sun-longitude");
Object.defineProperty(exports, "apparentSolarLongitude", { enumerable: true, get: function () { return sun_longitude_1.apparentSolarLongitude; } });
Object.defineProperty(exports, "equationOfTimeMinutes", { enumerable: true, get: function () { return sun_longitude_1.equationOfTimeMinutes; } });
var ten_gods_2 = __require("features/ten-gods");
Object.defineProperty(exports, "getTenGod", { enumerable: true, get: function () { return ten_gods_2.getTenGod; } });
Object.defineProperty(exports, "getBranchTenGod", { enumerable: true, get: function () { return ten_gods_2.getBranchTenGod; } });
Object.defineProperty(exports, "getTenGodChart", { enumerable: true, get: function () { return ten_gods_2.getTenGodChart; } });
var void_branches_2 = __require("features/void-branches");
Object.defineProperty(exports, "getVoidBranches", { enumerable: true, get: function () { return void_branches_2.getVoidBranches; } });
var luck_pillars_2 = __require("features/luck-pillars");
Object.defineProperty(exports, "getLuckPillars", { enumerable: true, get: function () { return luck_pillars_2.getLuckPillars; } });
var true_solar_time_2 = __require("time/true-solar-time");
Object.defineProperty(exports, "DEFAULT_LONGITUDE", { enumerable: true, get: function () { return true_solar_time_2.DEFAULT_LONGITUDE; } });
// ===== 입력 검증 =====
function validateBirthInfo(birthInfo) {
    if (birthInfo === null || typeof birthInfo !== 'object') {
        throw new TypeError('생년월일시 정보(birthInfo)는 객체여야 합니다.');
    }
    const { year, month, day, hour, minute } = birthInfo;
    if (birthInfo.isLunar !== undefined) {
        (0, validation_1.assertBoolean)(birthInfo.isLunar, '음력 여부(isLunar)');
    }
    if (birthInfo.isLeapMonth !== undefined) {
        (0, validation_1.assertBoolean)(birthInfo.isLeapMonth, '윤달 여부(isLeapMonth)');
    }
    if (birthInfo.dayBoundary !== undefined) {
        (0, validation_1.assertDayBoundary)(birthInfo.dayBoundary);
    }
    if (birthInfo.gender !== undefined) {
        (0, validation_1.assertGender)(birthInfo.gender);
    }
    if (birthInfo.trueSolarTime !== undefined) {
        const { trueSolarTime } = birthInfo;
        if (trueSolarTime === null || typeof trueSolarTime !== 'object' || Array.isArray(trueSolarTime)) {
            throw new TypeError('진태양시 옵션(trueSolarTime)은 객체여야 합니다.');
        }
        if (trueSolarTime.longitude !== undefined) {
            (0, validation_1.assertFiniteNumber)(trueSolarTime.longitude, '출생지 경도(trueSolarTime.longitude)');
            if (trueSolarTime.longitude < -180 || trueSolarTime.longitude > 180) {
                throw new RangeError(`출생지 경도(trueSolarTime.longitude)는 -180~180 범위여야 합니다: ${trueSolarTime.longitude}`);
            }
        }
        (0, validation_1.assertOptionalBoolean)(trueSolarTime.applyEquationOfTime, '균시차 보정 여부(trueSolarTime.applyEquationOfTime)');
        (0, validation_1.assertOptionalBoolean)(trueSolarTime.applyHistoricalDst, '과거 표준시·서머타임 보정 여부(trueSolarTime.applyHistoricalDst)');
    }
    // 사주 계산은 정밀 절입표 범위(1800~) 안에서만 분 단위로 정확하므로 음력 입력도 1800년부터
    // 허용한다. 음력 상한은 음력 테이블(~2100), 양력은 절입표(~2300) 범위를 따른다.
    // (음양력 변환 API 자체는 1391년부터 지원한다.)
    const minYear = solar_terms_data_1.SOLAR_TERM_DATA_MIN_YEAR;
    const maxYear = birthInfo.isLunar ? lunar_data_1.LUNAR_MAX_YEAR : solar_terms_data_1.SOLAR_TERM_DATA_MAX_YEAR;
    if (!Number.isInteger(year) || year < minYear || year > maxYear) {
        throw new RangeError(`연도(year)는 ${minYear}~${maxYear} 정수여야 합니다: ${year}`);
    }
    if (!Number.isInteger(hour) || hour < 0 || hour > 23) {
        throw new RangeError(`시(hour)는 0~23 정수여야 합니다: ${hour}`);
    }
    if (!Number.isInteger(minute) || minute < 0 || minute > 59) {
        throw new RangeError(`분(minute)은 0~59 정수여야 합니다: ${minute}`);
    }
    if (birthInfo.isLunar) {
        // 음력은 월 1~12, 일 1~30 기본 검사. 윤달·일수 세부 검증은 lunarToSolar 가 수행한다.
        if (!Number.isInteger(month) || month < 1 || month > 12) {
            throw new RangeError(`월(month)은 1~12 정수여야 합니다: ${month}`);
        }
        if (!Number.isInteger(day) || day < 1 || day > 30) {
            throw new RangeError(`음력 일(day)은 1~30 정수여야 합니다: ${day}`);
        }
    }
    else if (!(0, convert_1.isValidSolarDate)(year, month, day)) {
        throw new RangeError(`유효하지 않은 양력 날짜입니다: ${year}-${month}-${day}`);
    }
}
function hanjaOf(pillar) {
    return (constants_1.HEAVENLY_STEMS_HANJA[constants_1.HEAVENLY_STEMS.indexOf(pillar.heavenlyStem)] +
        constants_1.EARTHLY_BRANCHES_HANJA[constants_1.EARTHLY_BRANCHES.indexOf(pillar.earthlyBranch)]);
}
function elementOf(pillar) {
    return {
        stem: (0, elements_1.getHeavenlyStemElement)(pillar.heavenlyStem),
        branch: (0, elements_1.getEarthlyBranchElement)(pillar.earthlyBranch),
    };
}
function yinYangOf(pillar) {
    return {
        stem: (0, elements_1.getHeavenlyStemYinYang)(pillar.heavenlyStem),
        branch: (0, elements_1.getEarthlyBranchYinYang)(pillar.earthlyBranch),
    };
}
/**
 * 사주팔자를 계산합니다.
 *
 * @param birthInfo 생년월일시 정보
 * @returns 사주팔자(연주·월주·일주·시주)와 부가 명리 정보
 */
function calculateFourPillars(birthInfo) {
    validateBirthInfo(birthInfo);
    const { hour, minute } = birthInfo;
    let { year, month, day } = birthInfo;
    // 음력 입력 → 양력 변환
    if (birthInfo.isLunar) {
        const solar = (0, convert_1.lunarToSolar)(year, month, day, birthInfo.isLeapMonth ?? false);
        year = solar.year;
        month = solar.month;
        day = solar.day;
    }
    const resolved = (0, true_solar_time_1.resolveInstant)(year, month, day, hour, minute, birthInfo.trueSolarTime);
    const dayBoundary = birthInfo.dayBoundary ?? 'midnight';
    const pillars = (0, pillars_1.computeFourPillars)(resolved, year, dayBoundary);
    const fourPillars = {
        year: pillars.year,
        month: pillars.month,
        day: pillars.day,
        hour: pillars.hour,
    };
    // 부가 명리 정보
    const tenGods = (0, ten_gods_1.getTenGodChart)(fourPillars);
    const voidBranches = (0, void_branches_1.getVoidBranches)(pillars.day.heavenlyStem, pillars.day.earthlyBranch);
    let luckPillars;
    if (birthInfo.gender) {
        luckPillars = (0, luck_pillars_1.getLuckPillars)({
            instantUTCms: resolved.instantUTCms,
            birthYear: year,
            monthPillar: pillars.month,
            sajuYearStemIndex: constants_1.HEAVENLY_STEMS.indexOf(pillars.year.heavenlyStem),
            gender: birthInfo.gender,
        });
    }
    const yearString = `${pillars.year.heavenlyStem}${pillars.year.earthlyBranch}`;
    const monthString = `${pillars.month.heavenlyStem}${pillars.month.earthlyBranch}`;
    const dayString = `${pillars.day.heavenlyStem}${pillars.day.earthlyBranch}`;
    const hourString = `${pillars.hour.heavenlyStem}${pillars.hour.earthlyBranch}`;
    const yearHanja = hanjaOf(pillars.year);
    const monthHanja = hanjaOf(pillars.month);
    const dayHanja = hanjaOf(pillars.day);
    const hourHanja = hanjaOf(pillars.hour);
    return {
        ...fourPillars,
        yearElement: elementOf(pillars.year),
        monthElement: elementOf(pillars.month),
        dayElement: elementOf(pillars.day),
        hourElement: elementOf(pillars.hour),
        yearYinYang: yinYangOf(pillars.year),
        monthYinYang: yinYangOf(pillars.month),
        dayYinYang: yinYangOf(pillars.day),
        hourYinYang: yinYangOf(pillars.hour),
        yearString,
        monthString,
        dayString,
        hourString,
        yearHanja,
        monthHanja,
        dayHanja,
        hourHanja,
        tenGods,
        voidBranches,
        luckPillars,
        toString() {
            return fourPillarsToString(fourPillars);
        },
        toObject() {
            return { year: yearString, month: monthString, day: dayString, hour: hourString };
        },
        toHanjaObject() {
            return {
                year: { korean: yearString, hanja: yearHanja },
                month: { korean: monthString, hanja: monthHanja },
                day: { korean: dayString, hanja: dayHanja },
                hour: { korean: hourString, hanja: hourHanja },
            };
        },
        toHanjaString() {
            return `${yearHanja}年柱, ${monthHanja}月柱, ${dayHanja}日柱, ${hourHanja}時柱`;
        },
    };
}
/**
 * 사주를 한국어 문자열로 변환합니다.
 *
 * @returns "임신연주, 경술월주, 계유일주, 을묘시주" 형식의 문자열
 */
function fourPillarsToString(fourPillars) {
    const { year, month, day, hour } = fourPillars;
    (0, validation_1.assertPillar)(year, 'year');
    (0, validation_1.assertPillar)(month, 'month');
    (0, validation_1.assertPillar)(day, 'day');
    (0, validation_1.assertPillar)(hour, 'hour');
    return [
        `${year.heavenlyStem}${year.earthlyBranch}연주`,
        `${month.heavenlyStem}${month.earthlyBranch}월주`,
        `${day.heavenlyStem}${day.earthlyBranch}일주`,
        `${hour.heavenlyStem}${hour.earthlyBranch}시주`,
    ].join(', ');
}

  },
  "pillars": function (module, exports, __require) {
"use strict";
/**
 * 사주 4기둥(연주·월주·일주·시주) 계산.
 *
 * - 연주: 입춘(立春) 절입 순간을 경계로 한다.
 * - 월주: 절기(節) 기준, 정밀 절입 시각으로 판정한다.
 * - 일주: 60갑자 순환. 진태양시/야자시 옵션 반영.
 * - 시주: 일간(日干) 기준 시간 천간 + 지방 진태양시 기준 시진.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.computeFourPillars = computeFourPillars;
const constants_1 = __require("constants");
const ganji_1 = __require("ganji");
const solar_terms_1 = __require("astro/solar-terms");
const MS_PER_DAY = 86400000;
function mod(n, m) {
    return ((n % m) + m) % m;
}
/** 사주 연도 → 연주 */
function getYearPillar(sajuYear) {
    return {
        heavenlyStem: constants_1.HEAVENLY_STEMS[mod(sajuYear - 4, 10)],
        earthlyBranch: constants_1.EARTHLY_BRANCHES[mod(sajuYear - 4, 12)],
    };
}
/** 사주 연도 + 절기 월 번호(1=인월…12=축월) → 월주 */
function getMonthPillar(sajuYear, monthNumber) {
    const yearStem = mod(sajuYear - 4, 10);
    const yearStemMod5 = yearStem % 5;
    // 오호둔(五虎遁): 인월(1)부터 월간 전개
    const monthStemIndex = (yearStemMod5 * 2 + monthNumber + 1) % 10;
    return {
        heavenlyStem: constants_1.HEAVENLY_STEMS[monthStemIndex],
        earthlyBranch: constants_1.MONTH_BRANCHES[monthNumber],
    };
}
/** 양력 연/월/일(지방 진태양시 기준) → 60갑자 인덱스(0~59) */
function ganjiIndexForDate(year, month, day) {
    const anchorMs = Date.UTC(constants_1.DAY_PILLAR_ANCHOR.year, constants_1.DAY_PILLAR_ANCHOR.month - 1, constants_1.DAY_PILLAR_ANCHOR.day);
    const targetMs = Date.UTC(year, month - 1, day);
    const daysDiff = Math.round((targetMs - anchorMs) / MS_PER_DAY);
    return mod(constants_1.DAY_PILLAR_ANCHOR.ganjiIndex + daysDiff, 60);
}
/**
 * 지방 진태양시 기준 일주 계산.
 * 23:00~23:59 자시의 관법(dayBoundary)에 따라 일주와 시주 천간의 기준일이 갈린다.
 * - midnight: 일주·시주 모두 당일
 * - jasi: 일주·시주 모두 다음날
 * - splitJasi: 일주는 당일, 시주 천간만 다음날
 */
function computeDayPillar(apparentMs, dayBoundary) {
    const d = new Date(apparentMs);
    const baseGanji = ganjiIndexForDate(d.getUTCFullYear(), d.getUTCMonth() + 1, d.getUTCDate());
    const isLateZi = d.getUTCHours() >= 23;
    const nextGanji = (baseGanji + 1) % 60; // 60갑자는 하루에 1씩 증가
    let dayGanji = baseGanji; // 일주
    let hourStemGanji = baseGanji; // 시주 천간의 기준 일간
    if (isLateZi) {
        if (dayBoundary === 'jasi') {
            dayGanji = nextGanji;
            hourStemGanji = nextGanji;
        }
        else if (dayBoundary === 'splitJasi') {
            hourStemGanji = nextGanji;
        }
    }
    return { pillar: (0, ganji_1.pillarFromGanji)(dayGanji), dayStemIndex: hourStemGanji % 10 };
}
/** 시진(0=자 … 11=해) 계산 — 지방 진태양시 기준 */
function shichenForApparent(apparentMs) {
    const d = new Date(apparentMs);
    const totalMinutes = d.getUTCHours() * 60 + d.getUTCMinutes();
    return Math.floor(((totalMinutes + 60) % 1440) / 120);
}
/** 일간 인덱스 + 시진 → 시주 */
function getHourPillar(dayStemIndex, shichen) {
    const hourStemBase = (dayStemIndex % 5) * 2;
    const hourStemIndex = (hourStemBase + shichen) % 10;
    return {
        heavenlyStem: constants_1.HEAVENLY_STEMS[hourStemIndex],
        earthlyBranch: constants_1.EARTHLY_BRANCHES[shichen],
    };
}
/**
 * 4기둥 전체 계산.
 * @param resolved 진태양시 환산 결과
 * @param calendarYear 입력된 양력(KST) 연도 — 입춘 비교 기준
 * @param dayBoundary 일 경계 기준
 */
function computeFourPillars(resolved, calendarYear, dayBoundary) {
    const sajuYear = (0, solar_terms_1.sajuYearForInstant)(resolved.instantUTCms, calendarYear);
    const monthNumber = (0, solar_terms_1.sajuMonthForInstant)(resolved.instantUTCms);
    const yearPillar = getYearPillar(sajuYear);
    const monthPillar = getMonthPillar(sajuYear, monthNumber);
    const { pillar: dayPillar, dayStemIndex } = computeDayPillar(resolved.apparentMs, dayBoundary);
    const shichen = shichenForApparent(resolved.apparentMs);
    const hourPillar = getHourPillar(dayStemIndex, shichen);
    return { year: yearPillar, month: monthPillar, day: dayPillar, hour: hourPillar };
}

  },
  "time/korea-timezone": function (module, exports, __require) {
"use strict";
/**
 * 한국 표준시·서머타임(일광절약시간) 역사 테이블.
 * 출처: IANA tz database (Asia/Seoul zone + ROK rules).
 *
 * 시주(時柱)·일주(日柱) 경계를 정확히 잡으려면, 기록된 벽시계 시각을
 * 실제 UTC 절대 순간으로 환산해야 한다. 이를 위해 시대별 표준시 offset 과
 * 서머타임 적용 구간을 제공한다.
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.koreaCivilOffsetMin = koreaCivilOffsetMin;
/**
 * 표준시 전이 (오래된 → 최신 순서).
 * - 1908-04-01: +8:30 (동경 127.5°)
 * - 1912-01-01: +9:00 (동경 135°)
 * - 1954-03-21: +8:30 (동경 127.5°)
 * - 1961-08-10: +9:00 (동경 135°)
 */
const STANDARD_EPOCHS = [
    { year: 1908, month: 4, day: 1, offsetMin: 510 },
    { year: 1912, month: 1, day: 1, offsetMin: 540 },
    { year: 1954, month: 3, day: 21, offsetMin: 510 },
    { year: 1961, month: 8, day: 10, offsetMin: 540 },
];
/** 기본 표준 offset (1908 이전 및 fallback) */
const DEFAULT_OFFSET_MIN = 540;
const DST_INTERVALS = [
    { start: { y: 1948, mo: 6, d: 1, h: 0 }, end: { y: 1948, mo: 9, d: 13, h: 0 } },
    { start: { y: 1949, mo: 4, d: 3, h: 0 }, end: { y: 1949, mo: 9, d: 11, h: 0 } },
    { start: { y: 1950, mo: 4, d: 1, h: 0 }, end: { y: 1950, mo: 9, d: 10, h: 0 } },
    { start: { y: 1951, mo: 5, d: 6, h: 0 }, end: { y: 1951, mo: 9, d: 9, h: 0 } },
    { start: { y: 1955, mo: 5, d: 5, h: 0 }, end: { y: 1955, mo: 9, d: 9, h: 0 } },
    { start: { y: 1956, mo: 5, d: 20, h: 0 }, end: { y: 1956, mo: 9, d: 30, h: 0 } },
    { start: { y: 1957, mo: 5, d: 5, h: 0 }, end: { y: 1957, mo: 9, d: 22, h: 0 } },
    { start: { y: 1958, mo: 5, d: 4, h: 0 }, end: { y: 1958, mo: 9, d: 21, h: 0 } },
    { start: { y: 1959, mo: 5, d: 3, h: 0 }, end: { y: 1959, mo: 9, d: 20, h: 0 } },
    { start: { y: 1960, mo: 5, d: 1, h: 0 }, end: { y: 1960, mo: 9, d: 18, h: 0 } },
    { start: { y: 1987, mo: 5, d: 10, h: 2 }, end: { y: 1987, mo: 10, d: 11, h: 3 } },
    { start: { y: 1988, mo: 5, d: 8, h: 2 }, end: { y: 1988, mo: 10, d: 9, h: 3 } },
];
/** [y,mo,d,h] 를 비교 가능한 정수 키로 변환 */
function key(y, mo, d, h) {
    return ((y * 12 + (mo - 1)) * 31 + (d - 1)) * 24 + h;
}
/** 해당 벽시계 시각의 표준 offset(분)을 반환 */
function standardOffsetMin(y, mo, d) {
    const k = key(y, mo, d, 0);
    let offset = DEFAULT_OFFSET_MIN;
    for (const e of STANDARD_EPOCHS) {
        if (k >= key(e.year, e.month, e.day, 0)) {
            offset = e.offsetMin;
        }
        else {
            break;
        }
    }
    return offset;
}
/** 해당 벽시계 시각에 서머타임이 적용되는지 여부 */
function isDst(y, mo, d, h) {
    const k = key(y, mo, d, h);
    for (const iv of DST_INTERVALS) {
        if (k >= key(iv.start.y, iv.start.mo, iv.start.d, iv.start.h) && k < key(iv.end.y, iv.end.mo, iv.end.d, iv.end.h)) {
            return true;
        }
    }
    return false;
}
/**
 * 기록된 한국 벽시계 시각의 총 civil offset(분, 서머타임 포함)을 반환한다.
 * instantUTC = wallClock - totalOffset.
 */
function koreaCivilOffsetMin(y, mo, d, h) {
    const base = standardOffsetMin(y, mo, d);
    return base + (isDst(y, mo, d, h) ? 60 : 0);
}

  },
  "time/true-solar-time": function (module, exports, __require) {
"use strict";
/**
 * 진태양시(眞太陽時) 보정.
 *
 * 기록된 한국 벽시계 시각을 (1) 절대 UTC 순간과 (2) 출생지 지방 진태양시(local
 * apparent solar time)로 환산한다.
 *
 * - 연주/월주: 절기(절입)는 천문학적 절대 순간이므로 instantUTCms 로 판정한다.
 * - 일주/시주: 태양의 실제 위치(지방 진태양시)로 판정하므로 apparentMs 를 사용한다.
 *
 * 진태양시 옵션을 주지 않으면(기본) longitude=135, 균시차=0, 서머타임 미적용이 되어
 * 결과적으로 '입력 벽시계 = KST 표준시'로 동작한다(하위호환).
 */
Object.defineProperty(exports, "__esModule", { value: true });
exports.DEFAULT_LONGITUDE = void 0;
exports.resolveInstant = resolveInstant;
const sun_longitude_1 = __require("astro/sun-longitude");
const korea_timezone_1 = __require("time/korea-timezone");
const MINUTE_MS = 60000;
const KST_STANDARD_MERIDIAN = 135;
const KST_OFFSET_MIN = 540;
/** 한반도 평균 자오선 (기본 출생 경도) */
exports.DEFAULT_LONGITUDE = 127.5;
/**
 * 양력 벽시계 시각(한국 기준)을 절대 순간 및 지방 진태양시로 환산한다.
 *
 * @param year 양력 연
 * @param month 양력 월 (1-12)
 * @param day 양력 일
 * @param hour 시 (0-23)
 * @param minute 분 (0-59)
 * @param options 진태양시 옵션. 미지정 시 보정 없음(KST 표준시 그대로).
 */
function resolveInstant(year, month, day, hour, minute, options) {
    const wallMs = Date.UTC(year, month - 1, day, hour, minute, 0);
    if (!options) {
        // 보정 없음: 입력을 KST(UTC+9) 표준시로 간주
        const instantUTCms = wallMs - KST_OFFSET_MIN * MINUTE_MS;
        const apparentMs = instantUTCms + KST_STANDARD_MERIDIAN * 4 * MINUTE_MS; // = wallMs
        return { instantUTCms, apparentMs };
    }
    const longitude = options.longitude ?? exports.DEFAULT_LONGITUDE;
    const applyEoT = options.applyEquationOfTime ?? true;
    const applyDst = options.applyHistoricalDst ?? true;
    const civilOffsetMin = applyDst ? (0, korea_timezone_1.koreaCivilOffsetMin)(year, month, day, hour) : KST_OFFSET_MIN;
    const instantUTCms = wallMs - civilOffsetMin * MINUTE_MS;
    const eotMin = applyEoT ? (0, sun_longitude_1.equationOfTimeMinutes)(instantUTCms) : 0;
    const apparentMs = instantUTCms + (longitude * 4 + eotMin) * MINUTE_MS;
    return { instantUTCms, apparentMs };
}

  },
  "types": function (module, exports, __require) {
"use strict";
/**
 * 만세력 라이브러리 타입 정의
 */
Object.defineProperty(exports, "__esModule", { value: true });

  },
  "validation": function (module, exports, __require) {
"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.assertIntegerInRange = assertIntegerInRange;
exports.assertFiniteNumber = assertFiniteNumber;
exports.assertBoolean = assertBoolean;
exports.assertOptionalBoolean = assertOptionalBoolean;
exports.assertHeavenlyStem = assertHeavenlyStem;
exports.assertEarthlyBranch = assertEarthlyBranch;
exports.assertPillar = assertPillar;
exports.assertGender = assertGender;
exports.assertDayBoundary = assertDayBoundary;
const constants_1 = __require("constants");
function assertIntegerInRange(value, min, max, name) {
    if (typeof value !== 'number' || !Number.isInteger(value)) {
        throw new RangeError(`${name}은 정수여야 합니다: ${String(value)}`);
    }
    if (value < min || value > max) {
        throw new RangeError(`${name}은 ${min}~${max} 범위여야 합니다: ${value}`);
    }
}
function assertFiniteNumber(value, name) {
    if (typeof value !== 'number' || !Number.isFinite(value)) {
        throw new RangeError(`${name}은 유한한 숫자여야 합니다: ${String(value)}`);
    }
}
function assertBoolean(value, name) {
    if (typeof value !== 'boolean') {
        throw new TypeError(`${name}은 boolean 이어야 합니다: ${String(value)}`);
    }
}
function assertOptionalBoolean(value, name) {
    if (value !== undefined) {
        assertBoolean(value, name);
    }
}
function assertHeavenlyStem(value, name = '천간') {
    if (typeof value !== 'string' || !constants_1.HEAVENLY_STEMS.includes(value)) {
        throw new RangeError(`${name}은 유효한 천간이어야 합니다: ${String(value)}`);
    }
}
function assertEarthlyBranch(value, name = '지지') {
    if (typeof value !== 'string' || !constants_1.EARTHLY_BRANCHES.includes(value)) {
        throw new RangeError(`${name}은 유효한 지지여야 합니다: ${String(value)}`);
    }
}
function assertPillar(value, name = '기둥') {
    if (value === null || typeof value !== 'object') {
        throw new TypeError(`${name}은 객체여야 합니다.`);
    }
    const pillar = value;
    assertHeavenlyStem(pillar.heavenlyStem, `${name}.heavenlyStem`);
    assertEarthlyBranch(pillar.earthlyBranch, `${name}.earthlyBranch`);
}
function assertGender(value, name = '성별(gender)') {
    if (value !== 'male' && value !== 'female') {
        throw new RangeError(`${name}은 'male' 또는 'female' 이어야 합니다: ${String(value)}`);
    }
}
function assertDayBoundary(value, name = '일 경계(dayBoundary)') {
    if (value !== 'midnight' && value !== 'jasi' && value !== 'splitJasi') {
        throw new RangeError(`${name}는 'midnight', 'jasi', 'splitJasi' 중 하나여야 합니다: ${String(value)}`);
    }
}

  }
};

const __cache = Object.create(null);
function __require(id) {
  if (__cache[id]) return __cache[id].exports;
  const factory = __factory[id];
  if (!factory) throw new Error('manseryeok 모듈을 찾을 수 없습니다: ' + id);
  const mod = { exports: {} };
  __cache[id] = mod;
  factory(mod, mod.exports, __require);
  return mod.exports;
}

const __m = __require('index');
export const HEAVENLY_STEMS = __m.HEAVENLY_STEMS;
export const HEAVENLY_STEMS_HANJA = __m.HEAVENLY_STEMS_HANJA;
export const EARTHLY_BRANCHES = __m.EARTHLY_BRANCHES;
export const EARTHLY_BRANCHES_HANJA = __m.EARTHLY_BRANCHES_HANJA;
export const YIN_YANG = __m.YIN_YANG;
export const FIVE_ELEMENTS = __m.FIVE_ELEMENTS;
export const TEN_GOD_HANJA = __m.TEN_GOD_HANJA;
export const getHeavenlyStemYinYang = __m.getHeavenlyStemYinYang;
export const getHeavenlyStemElement = __m.getHeavenlyStemElement;
export const getEarthlyBranchYinYang = __m.getEarthlyBranchYinYang;
export const getEarthlyBranchElement = __m.getEarthlyBranchElement;
export const lunarToSolar = __m.lunarToSolar;
export const solarToLunar = __m.solarToLunar;
export const isValidSolarDate = __m.isValidSolarDate;
export const LUNAR_MIN_YEAR = __m.LUNAR_MIN_YEAR;
export const LUNAR_MAX_YEAR = __m.LUNAR_MAX_YEAR;
export const getSolarTerm = __m.getSolarTerm;
export const getSolarTermsOfYear = __m.getSolarTermsOfYear;
export const SOLAR_TERM_NAMES = __m.SOLAR_TERM_NAMES;
export const SOLAR_TERM_NAMES_HANJA = __m.SOLAR_TERM_NAMES_HANJA;
export const apparentSolarLongitude = __m.apparentSolarLongitude;
export const equationOfTimeMinutes = __m.equationOfTimeMinutes;
export const getTenGod = __m.getTenGod;
export const getBranchTenGod = __m.getBranchTenGod;
export const getTenGodChart = __m.getTenGodChart;
export const getVoidBranches = __m.getVoidBranches;
export const getLuckPillars = __m.getLuckPillars;
export const DEFAULT_LONGITUDE = __m.DEFAULT_LONGITUDE;
export const calculateFourPillars = __m.calculateFourPillars;
export const fourPillarsToString = __m.fourPillarsToString;
export default __m;
