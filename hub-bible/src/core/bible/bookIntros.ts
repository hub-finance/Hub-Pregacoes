/**
 * Ficha de cada livro da Bíblia: autor, destinatários, data, gênero e
 * propósito. Pedido do pregador (regra-mestra): toda interpretação começa
 * pelo autor, pelos primeiros leitores e pelo propósito do livro — e o motor
 * sem IA não tinha esses dados.
 *
 * Os dados seguem o consenso conservador e dizem quando a autoria é
 * tradicional ou desconhecida e quando a data é aproximada. Não é Escritura:
 * é contexto para ler o texto.
 */

import { getLang } from '../i18n';

export interface BookIntro {
  author: string;
  audience: string;
  date: string;
  genre: string;
  purpose: string;
}

type Row = [osis: string, pt: [string, string, string, string, string], en: [string, string, string, string, string]];

const ROWS: Row[] = [
  ['GEN', ['Moisés, segundo a tradição judaica e cristã', 'Israel, o povo da aliança', 'c. 1440–1400 a.C. (data tradicional)', 'Narrativa histórica (Lei / Pentateuco)', 'Mostrar a origem do mundo, do pecado e do povo da promessa: Deus cria, o homem cai e Deus começa a redenção pela aliança com Abraão.'],
    ['Moses, by Jewish and Christian tradition', 'Israel, the covenant people', 'c. 1440–1400 BC (traditional date)', 'Historical narrative (Law / Pentateuch)', 'To show the origin of the world, of sin and of the people of promise: God creates, man falls and God begins redemption through the covenant with Abraham.']],
  ['EXO', ['Moisés, segundo a tradição', 'Israel, recém-liberto do Egito', 'c. 1440–1400 a.C. (data tradicional)', 'Narrativa histórica e lei', 'Narrar a libertação do Egito, a aliança no Sinai e a habitação de Deus no meio do seu povo (o tabernáculo).'],
    ['Moses, by tradition', 'Israel, newly freed from Egypt', 'c. 1440–1400 BC (traditional date)', 'Historical narrative and law', 'To tell of the deliverance from Egypt, the covenant at Sinai and God dwelling among His people (the tabernacle).']],
  ['LEV', ['Moisés, segundo a tradição', 'Os sacerdotes e o povo de Israel', 'c. 1440–1400 a.C. (data tradicional)', 'Lei (instruções de culto e santidade)', 'Ensinar como um povo pecador se aproxima do Deus santo: sacrifícios, sacerdócio, pureza e as festas.'],
    ['Moses, by tradition', 'The priests and the people of Israel', 'c. 1440–1400 BC (traditional date)', 'Law (worship and holiness)', 'To teach how a sinful people may approach the holy God: sacrifices, priesthood, purity and the feasts.']],
  ['NUM', ['Moisés, segundo a tradição', 'Israel no deserto', 'c. 1440–1400 a.C. (data tradicional)', 'Narrativa histórica e lei', 'Registrar a peregrinação no deserto: a incredulidade que custou uma geração e a fidelidade de Deus à promessa.'],
    ['Moses, by tradition', 'Israel in the wilderness', 'c. 1440–1400 BC (traditional date)', 'Historical narrative and law', 'To record the wilderness journey: the unbelief that cost a generation and God\'s faithfulness to His promise.']],
  ['DEU', ['Moisés (o relato da sua morte foi acrescentado depois)', 'A nova geração, prestes a entrar em Canaã', 'c. 1400 a.C. (data tradicional)', 'Discursos de aliança (lei)', 'Renovar a aliança com a nova geração: amar a Deus de todo o coração, obedecer e escolher a vida.'],
    ['Moses (the account of his death was added later)', 'The new generation about to enter Canaan', 'c. 1400 BC (traditional date)', 'Covenant speeches (law)', 'To renew the covenant with the new generation: love God with all the heart, obey and choose life.']],
  ['JOS', ['Josué, em grande parte, segundo a tradição', 'Israel', 'c. 1400–1370 a.C.', 'Narrativa histórica', 'Mostrar Deus cumprindo a promessa da terra pela fé e pela obediência do seu povo sob Josué.'],
    ['Largely Joshua, by tradition', 'Israel', 'c. 1400–1370 BC', 'Historical narrative', 'To show God fulfilling the promise of the land through the faith and obedience of His people under Joshua.']],
  ['JDG', ['Desconhecido (a tradição judaica cita Samuel)', 'Israel, no início da monarquia', 'c. 1050–1000 a.C.', 'Narrativa histórica', 'Mostrar o ciclo de pecado, opressão, clamor e livramento quando "cada um fazia o que parecia reto aos seus olhos".'],
    ['Unknown (Jewish tradition names Samuel)', 'Israel, early in the monarchy', 'c. 1050–1000 BC', 'Historical narrative', 'To show the cycle of sin, oppression, crying out and deliverance when "everyone did what was right in his own eyes".']],
  ['RUT', ['Desconhecido', 'Israel', 'Época da monarquia (a genealogia chega a Davi)', 'Narrativa histórica', 'Mostrar a fidelidade de Deus e a redenção pelo parente resgatador, na família de onde viria Davi.'],
    ['Unknown', 'Israel', 'Monarchy period (the genealogy reaches David)', 'Historical narrative', 'To show God\'s faithfulness and redemption by the kinsman-redeemer, in the family from which David would come.']],
  ['1SA', ['Desconhecido (inclui registros de Samuel, Natã e Gade)', 'Israel', 'Depois da divisão do reino (c. 930 a.C. ou mais tarde)', 'Narrativa histórica', 'Narrar a passagem dos juízes à monarquia: Samuel, a queda de Saul e a escolha de Davi.'],
    ['Unknown (draws on records of Samuel, Nathan and Gad)', 'Israel', 'After the kingdom divided (c. 930 BC or later)', 'Historical narrative', 'To tell of the move from the judges to the monarchy: Samuel, Saul\'s fall and the choice of David.']],
  ['2SA', ['Desconhecido (continuação de 1 Samuel)', 'Israel', 'Depois da divisão do reino (c. 930 a.C. ou mais tarde)', 'Narrativa histórica', 'Narrar o reinado de Davi e a aliança davídica, com as consequências do seu pecado.'],
    ['Unknown (continues 1 Samuel)', 'Israel', 'After the kingdom divided (c. 930 BC or later)', 'Historical narrative', 'To tell of David\'s reign and the Davidic covenant, with the consequences of his sin.']],
  ['1KI', ['Desconhecido (a tradição judaica cita Jeremias)', 'Israel no exílio', 'c. 560–540 a.C.', 'Narrativa histórica', 'Explicar a divisão e a decadência do reino a partir da fidelidade ou infidelidade dos reis à aliança.'],
    ['Unknown (Jewish tradition names Jeremiah)', 'Israel in exile', 'c. 560–540 BC', 'Historical narrative', 'To explain the division and decline of the kingdom by the kings\' faithfulness or unfaithfulness to the covenant.']],
  ['2KI', ['Desconhecido (continuação de 1 Reis)', 'Israel no exílio', 'c. 560–540 a.C.', 'Narrativa histórica', 'Mostrar por que Israel e Judá foram ao exílio e manter viva a esperança na linhagem de Davi.'],
    ['Unknown (continues 1 Kings)', 'Israel in exile', 'c. 560–540 BC', 'Historical narrative', 'To show why Israel and Judah went into exile and keep hope alive in David\'s line.']],
  ['1CH', ['Desconhecido (a tradição cita Esdras)', 'Os judeus que voltaram do exílio', 'c. 450–400 a.C.', 'Narrativa histórica', 'Lembrar aos que voltaram que são o povo da aliança, ligado a Davi e ao culto no templo.'],
    ['Unknown (tradition names Ezra)', 'The Jews who returned from exile', 'c. 450–400 BC', 'Historical narrative', 'To remind the returned exiles that they are the covenant people, tied to David and to temple worship.']],
  ['2CH', ['Desconhecido (continuação de 1 Crônicas)', 'Os judeus que voltaram do exílio', 'c. 450–400 a.C.', 'Narrativa histórica', 'Narrar os reis de Judá do ponto de vista do templo: a bênção vem com a busca de Deus e o arrependimento.'],
    ['Unknown (continues 1 Chronicles)', 'The Jews who returned from exile', 'c. 450–400 BC', 'Historical narrative', 'To tell of Judah\'s kings from the temple\'s point of view: blessing comes with seeking God and repentance.']],
  ['EZR', ['Esdras, segundo a tradição', 'Os judeus que voltaram do exílio', 'c. 450–440 a.C.', 'Narrativa histórica', 'Mostrar Deus trazendo o povo de volta, restaurando o templo e reformando a vida pela Palavra.'],
    ['Ezra, by tradition', 'The Jews who returned from exile', 'c. 450–440 BC', 'Historical narrative', 'To show God bringing His people back, restoring the temple and reforming life by the Word.']],
  ['NEH', ['Neemias (memórias em primeira pessoa)', 'Os judeus em Jerusalém', 'c. 430–420 a.C.', 'Narrativa histórica (memórias)', 'Narrar a reconstrução dos muros e a renovação da aliança sob a liderança de Neemias.'],
    ['Nehemiah (first-person memoirs)', 'The Jews in Jerusalem', 'c. 430–420 BC', 'Historical narrative (memoir)', 'To tell of rebuilding the walls and renewing the covenant under Nehemiah\'s leadership.']],
  ['EST', ['Desconhecido', 'Os judeus da dispersão', 'c. 460–400 a.C.', 'Narrativa histórica', 'Mostrar a providência de Deus preservando o seu povo, mesmo sem o nome dele aparecer no livro; origem da festa de Purim.'],
    ['Unknown', 'The Jews of the dispersion', 'c. 460–400 BC', 'Historical narrative', 'To show God\'s providence preserving His people, though His name does not appear in the book; origin of Purim.']],
  ['JOB', ['Desconhecido', 'O povo de Deus (sem destinatário definido)', 'Incerta; o cenário é patriarcal', 'Sabedoria (poesia com moldura narrativa)', 'Tratar do sofrimento do justo e da soberania e sabedoria de Deus, que se revela a Jó.'],
    ['Unknown', 'God\'s people (no defined audience)', 'Uncertain; the setting is patriarchal', 'Wisdom (poetry in a narrative frame)', 'To deal with the suffering of the righteous and with God\'s sovereignty and wisdom, revealed to Job.']],
  ['PSA', ['Vários: Davi (cerca de 73 salmos), Asafe, os filhos de Corá, Salomão, Moisés e outros', 'Israel, no culto e na oração', 'c. 1400–450 a.C. (reunidos ao longo de séculos)', 'Poesia (cânticos e orações)', 'Dar ao povo de Deus palavras de louvor, lamento, confiança, arrependimento e esperança no Rei e no Messias.'],
    ['Several: David (about 73 psalms), Asaph, the sons of Korah, Solomon, Moses and others', 'Israel, in worship and prayer', 'c. 1400–450 BC (collected over centuries)', 'Poetry (songs and prayers)', 'To give God\'s people words of praise, lament, trust, repentance and hope in the King and the Messiah.']],
  ['PRO', ['Principalmente Salomão; também Agur, Lemuel e outros sábios', 'Os jovens e todo o povo de Deus', 'c. 950–700 a.C.', 'Sabedoria', 'Ensinar a viver com sabedoria no dia a dia, a partir do temor do Senhor.'],
    ['Mainly Solomon; also Agur, Lemuel and other sages', 'The young and all God\'s people', 'c. 950–700 BC', 'Wisdom', 'To teach how to live wisely day by day, starting from the fear of the Lord.']],
  ['ECC', ['"O Pregador", filho de Davi; tradicionalmente Salomão', 'O povo de Deus', 'c. 935 a.C. (se Salomão)', 'Sabedoria', 'Mostrar que a vida "debaixo do sol", sem Deus, é vaidade, e concluir: teme a Deus e guarda os seus mandamentos.'],
    ['"The Preacher", son of David; traditionally Solomon', 'God\'s people', 'c. 935 BC (if Solomon)', 'Wisdom', 'To show that life "under the sun", without God, is vanity, and conclude: fear God and keep His commandments.']],
  ['SNG', ['Salomão, segundo o título', 'Israel', 'c. 960 a.C. (se Salomão)', 'Poesia (cântico de amor)', 'Celebrar o amor e a fidelidade no casamento como dom de Deus.'],
    ['Solomon, according to the title', 'Israel', 'c. 960 BC (if Solomon)', 'Poetry (love song)', 'To celebrate love and faithfulness in marriage as God\'s gift.']],
  ['ISA', ['Isaías, filho de Amoz', 'Judá e Jerusalém', 'c. 740–680 a.C.', 'Profecia', 'Chamar Judá ao arrependimento, anunciar juízo e consolo e revelar o Messias: o Servo sofredor e o Rei vindouro.'],
    ['Isaiah son of Amoz', 'Judah and Jerusalem', 'c. 740–680 BC', 'Prophecy', 'To call Judah to repentance, announce judgment and comfort, and reveal the Messiah: the suffering Servant and coming King.']],
  ['JER', ['Jeremias (com o escriba Baruque)', 'Judá, antes e durante a queda de Jerusalém', 'c. 627–580 a.C.', 'Profecia', 'Anunciar o juízo pela quebra da aliança e prometer a Nova Aliança, com a lei escrita no coração.'],
    ['Jeremiah (with the scribe Baruch)', 'Judah, before and during Jerusalem\'s fall', 'c. 627–580 BC', 'Prophecy', 'To announce judgment for breaking the covenant and promise the New Covenant, with the law written on the heart.']],
  ['LAM', ['Tradicionalmente Jeremias', 'Os judeus depois da destruição de Jerusalém', 'c. 586 a.C.', 'Poesia (lamento)', 'Chorar a destruição de Jerusalém e reafirmar a esperança: as misericórdias do Senhor se renovam a cada manhã.'],
    ['Traditionally Jeremiah', 'The Jews after Jerusalem\'s destruction', 'c. 586 BC', 'Poetry (lament)', 'To mourn Jerusalem\'s destruction and reaffirm hope: the Lord\'s mercies are new every morning.']],
  ['EZK', ['Ezequiel, sacerdote e profeta', 'Os exilados na Babilônia', 'c. 593–570 a.C.', 'Profecia (com visões)', 'Mostrar a glória de Deus, o juízo sobre Jerusalém e a restauração: coração novo, Espírito novo e o novo templo.'],
    ['Ezekiel, priest and prophet', 'The exiles in Babylon', 'c. 593–570 BC', 'Prophecy (with visions)', 'To show God\'s glory, judgment on Jerusalem and restoration: a new heart, a new Spirit and the new temple.']],
  ['DAN', ['Daniel, segundo o livro e a tradição', 'Os judeus no exílio', 'c. 530 a.C. (data tradicional)', 'Narrativa e profecia apocalíptica', 'Mostrar que Deus governa os reinos da terra e estabelecerá o seu Reino eterno, por meio do Filho do Homem.'],
    ['Daniel, by the book and tradition', 'The Jews in exile', 'c. 530 BC (traditional date)', 'Narrative and apocalyptic prophecy', 'To show that God rules the kingdoms of the earth and will establish His eternal Kingdom through the Son of Man.']],
  ['HOS', ['Oseias', 'O Reino do Norte (Israel)', 'c. 755–715 a.C.', 'Profecia', 'Mostrar, pelo casamento do profeta, o amor fiel de Deus por um povo infiel e chamá-lo de volta.'],
    ['Hosea', 'The Northern Kingdom (Israel)', 'c. 755–715 BC', 'Prophecy', 'To show, through the prophet\'s marriage, God\'s faithful love for an unfaithful people and call them back.']],
  ['JOL', ['Joel, filho de Petuel', 'Judá', 'Incerta (propostas entre o séc. IX e o V a.C.)', 'Profecia', 'Chamar ao arrependimento diante do Dia do Senhor e prometer o derramar do Espírito sobre toda a carne.'],
    ['Joel son of Pethuel', 'Judah', 'Uncertain (proposals from the 9th to the 5th century BC)', 'Prophecy', 'To call to repentance before the Day of the Lord and promise the outpouring of the Spirit on all flesh.']],
  ['AMO', ['Amós, pastor de Tecoa', 'O Reino do Norte (Israel)', 'c. 760–750 a.C.', 'Profecia', 'Denunciar a injustiça e a religião vazia: que o juízo corra como as águas e a justiça como ribeiro perene.'],
    ['Amos, a shepherd from Tekoa', 'The Northern Kingdom (Israel)', 'c. 760–750 BC', 'Prophecy', 'To denounce injustice and empty religion: let justice roll down like waters.']],
  ['OBA', ['Obadias', 'Edom e Judá', 'Provavelmente pouco depois de 586 a.C.', 'Profecia', 'Anunciar o juízo sobre Edom pela violência contra Judá e a vitória final do Reino do Senhor.'],
    ['Obadiah', 'Edom and Judah', 'Probably soon after 586 BC', 'Prophecy', 'To announce judgment on Edom for its violence against Judah and the final victory of the Lord\'s Kingdom.']],
  ['JON', ['Desconhecido; o protagonista é Jonas, filho de Amitai', 'Israel', 'O cenário é c. 780–750 a.C.', 'Narrativa profética', 'Mostrar a misericórdia de Deus também pelos gentios e confrontar a estreiteza do coração do profeta.'],
    ['Unknown; the main figure is Jonah son of Amittai', 'Israel', 'Set c. 780–750 BC', 'Prophetic narrative', 'To show God\'s mercy toward the Gentiles too and confront the narrowness of the prophet\'s heart.']],
  ['MIC', ['Miqueias de Moresete', 'Judá e Israel', 'c. 735–700 a.C.', 'Profecia', 'Denunciar o pecado, anunciar juízo e esperança e predizer o Governante nascido em Belém.'],
    ['Micah of Moresheth', 'Judah and Israel', 'c. 735–700 BC', 'Prophecy', 'To denounce sin, announce judgment and hope, and foretell the Ruler born in Bethlehem.']],
  ['NAM', ['Naum, o elcosita', 'Judá (sobre Nínive)', 'c. 663–612 a.C.', 'Profecia', 'Anunciar a queda de Nínive e consolar Judá: o Senhor é bom e fortaleza no dia da angústia.'],
    ['Nahum the Elkoshite', 'Judah (concerning Nineveh)', 'c. 663–612 BC', 'Prophecy', 'To announce Nineveh\'s fall and comfort Judah: the Lord is good, a stronghold in the day of trouble.']],
  ['HAB', ['Habacuque', 'Judá', 'c. 610–600 a.C.', 'Profecia (diálogo com Deus)', 'Responder à pergunta de por que Deus tolera o mal: o justo viverá pela sua fé.'],
    ['Habakkuk', 'Judah', 'c. 610–600 BC', 'Prophecy (dialogue with God)', 'To answer why God tolerates evil: the righteous shall live by faith.']],
  ['ZEP', ['Sofonias', 'Judá, no tempo do rei Josias', 'c. 640–620 a.C.', 'Profecia', 'Anunciar o Dia do Senhor e a restauração de um remanescente humilde, sobre o qual Deus se alegra com cânticos.'],
    ['Zephaniah', 'Judah, in King Josiah\'s time', 'c. 640–620 BC', 'Prophecy', 'To announce the Day of the Lord and the restoration of a humble remnant over whom God rejoices with singing.']],
  ['HAG', ['Ageu', 'Os judeus que voltaram do exílio', '520 a.C.', 'Profecia', 'Despertar o povo para reconstruir o templo e prometer uma glória maior para a casa de Deus.'],
    ['Haggai', 'The Jews who returned from exile', '520 BC', 'Prophecy', 'To stir the people to rebuild the temple and promise a greater glory for God\'s house.']],
  ['ZEC', ['Zacarias, filho de Baraquias', 'Os judeus que voltaram do exílio', 'c. 520–480 a.C.', 'Profecia (com visões)', 'Encorajar a reconstrução e anunciar o Rei que vem humilde, montado num jumento, e o Pastor ferido.'],
    ['Zechariah son of Berechiah', 'The Jews who returned from exile', 'c. 520–480 BC', 'Prophecy (with visions)', 'To encourage the rebuilding and announce the King coming humbly on a donkey, and the stricken Shepherd.']],
  ['MAL', ['Malaquias', 'Os judeus depois da volta do exílio', 'c. 450–430 a.C.', 'Profecia (disputas)', 'Confrontar o culto descuidado e a infidelidade e anunciar o mensageiro que prepara o caminho do Senhor.'],
    ['Malachi', 'The Jews after the return from exile', 'c. 450–430 BC', 'Prophecy (disputations)', 'To confront careless worship and unfaithfulness and announce the messenger who prepares the Lord\'s way.']],
  ['MAT', ['Mateus (Levi), apóstolo, segundo a tradição da Igreja', 'Principalmente cristãos de origem judaica', 'c. 50–70 d.C.', 'Evangelho', 'Mostrar que Jesus é o Messias prometido, o Filho de Davi que cumpre as Escrituras e anuncia o Reino dos céus.'],
    ['Matthew (Levi) the apostle, by church tradition', 'Mainly Jewish Christians', 'c. AD 50–70', 'Gospel', 'To show that Jesus is the promised Messiah, the Son of David who fulfills the Scriptures and proclaims the Kingdom of heaven.']],
  ['MRK', ['João Marcos, a partir da pregação de Pedro, segundo a tradição', 'Principalmente cristãos gentios, talvez em Roma', 'c. 55–65 d.C.', 'Evangelho', 'Apresentar Jesus, o Filho de Deus, que serve, age com autoridade e dá a sua vida em resgate por muitos.'],
    ['John Mark, from Peter\'s preaching, by tradition', 'Mainly Gentile Christians, perhaps in Rome', 'c. AD 55–65', 'Gospel', 'To present Jesus, the Son of God, who serves, acts with authority and gives His life as a ransom for many.']],
  ['LUK', ['Lucas, médico e companheiro de Paulo', 'Teófilo e, por ele, os leitores gentios', 'c. 60–62 d.C.', 'Evangelho (narrativa histórica)', 'Dar um relato ordenado e confiável da vida de Jesus, o Salvador de todos, que busca e salva o perdido.'],
    ['Luke, physician and companion of Paul', 'Theophilus and, through him, Gentile readers', 'c. AD 60–62', 'Gospel (historical narrative)', 'To give an orderly, reliable account of the life of Jesus, the Savior of all, who seeks and saves the lost.']],
  ['JHN', ['João, o discípulo amado, segundo a tradição', 'Judeus e gentios, crentes e buscadores', 'c. 85–95 d.C.', 'Evangelho', 'Levar a crer que Jesus é o Cristo, o Filho de Deus, e, crendo, ter vida em seu nome (Jo 20.31).'],
    ['John, the beloved disciple, by tradition', 'Jews and Gentiles, believers and seekers', 'c. AD 85–95', 'Gospel', 'That readers may believe that Jesus is the Christ, the Son of God, and believing have life in His name (John 20:31).']],
  ['ACT', ['Lucas (continuação do seu Evangelho)', 'Teófilo e a Igreja', 'c. 62 d.C.', 'Narrativa histórica', 'Narrar como o Espírito Santo levou o Evangelho de Jerusalém até Roma pela Igreja.'],
    ['Luke (continuing his Gospel)', 'Theophilus and the church', 'c. AD 62', 'Historical narrative', 'To tell how the Holy Spirit carried the Gospel from Jerusalem to Rome through the church.']],
  ['ROM', ['Paulo', 'A igreja em Roma (judeus e gentios)', 'c. 57 d.C.', 'Epístola', 'Expor o Evangelho: a justiça de Deus revelada pela fé, a justificação, a vida no Espírito e a unidade de judeus e gentios.'],
    ['Paul', 'The church in Rome (Jews and Gentiles)', 'c. AD 57', 'Epistle', 'To set out the Gospel: God\'s righteousness revealed by faith, justification, life in the Spirit and the unity of Jews and Gentiles.']],
  ['1CO', ['Paulo', 'A igreja em Corinto', 'c. 55 d.C.', 'Epístola', 'Corrigir divisões, imoralidade e desordem no culto, ensinar sobre os dons, o amor e a ressurreição.'],
    ['Paul', 'The church in Corinth', 'c. AD 55', 'Epistle', 'To correct divisions, immorality and disorder in worship, and teach on the gifts, love and the resurrection.']],
  ['2CO', ['Paulo', 'A igreja em Corinto', 'c. 56 d.C.', 'Epístola', 'Defender o seu ministério, falar da Nova Aliança e da nova criação, e da força de Deus na fraqueza.'],
    ['Paul', 'The church in Corinth', 'c. AD 56', 'Epistle', 'To defend his ministry and speak of the New Covenant, the new creation and God\'s strength in weakness.']],
  ['GAL', ['Paulo', 'As igrejas da Galácia', 'c. 48–55 d.C.', 'Epístola', 'Defender a justificação pela fé, sem as obras da lei, e a liberdade em Cristo vivida no Espírito.'],
    ['Paul', 'The churches of Galatia', 'c. AD 48–55', 'Epistle', 'To defend justification by faith apart from works of the law, and freedom in Christ lived in the Spirit.']],
  ['EPH', ['Paulo', 'A igreja em Éfeso e, provavelmente, as igrejas da região', 'c. 60–62 d.C. (prisão)', 'Epístola', 'Mostrar a posição do crente em Cristo, a Igreja como corpo dele e a vida e a batalha que decorrem disso.'],
    ['Paul', 'The church in Ephesus and probably the region\'s churches', 'c. AD 60–62 (imprisonment)', 'Epistle', 'To show the believer\'s position in Christ, the church as His body, and the life and warfare that follow.']],
  ['PHP', ['Paulo (com Timóteo)', 'A igreja em Filipos', 'c. 60–62 d.C. (prisão)', 'Epístola', 'Agradecer, encorajar à alegria e à unidade e apresentar o exemplo de Cristo que se esvaziou.'],
    ['Paul (with Timothy)', 'The church in Philippi', 'c. AD 60–62 (imprisonment)', 'Epistle', 'To give thanks, encourage joy and unity, and present the example of Christ who emptied Himself.']],
  ['COL', ['Paulo (com Timóteo)', 'A igreja em Colossos', 'c. 60–62 d.C. (prisão)', 'Epístola', 'Afirmar a supremacia e a suficiência de Cristo contra ensinos falsos: nele habita toda a plenitude.'],
    ['Paul (with Timothy)', 'The church in Colossae', 'c. AD 60–62 (imprisonment)', 'Epistle', 'To affirm Christ\'s supremacy and sufficiency against false teaching: in Him all the fullness dwells.']],
  ['1TH', ['Paulo (com Silvano e Timóteo)', 'A igreja em Tessalônica', 'c. 50–51 d.C.', 'Epístola', 'Encorajar uma igreja nova na perseguição e ensinar sobre a santificação e a vinda do Senhor.'],
    ['Paul (with Silvanus and Timothy)', 'The church in Thessalonica', 'c. AD 50–51', 'Epistle', 'To encourage a young church under persecution and teach on holiness and the Lord\'s coming.']],
  ['2TH', ['Paulo (com Silvano e Timóteo)', 'A igreja em Tessalônica', 'c. 51–52 d.C.', 'Epístola', 'Corrigir a ideia de que o Dia do Senhor já tinha chegado e chamar à firmeza e ao trabalho.'],
    ['Paul (with Silvanus and Timothy)', 'The church in Thessalonica', 'c. AD 51–52', 'Epistle', 'To correct the idea that the Day of the Lord had already come and call to steadfastness and work.']],
  ['1TI', ['Paulo', 'Timóteo, em Éfeso', 'c. 62–64 d.C.', 'Epístola pastoral', 'Orientar Timóteo sobre a sã doutrina, a ordem na igreja e as qualificações dos líderes.'],
    ['Paul', 'Timothy, in Ephesus', 'c. AD 62–64', 'Pastoral epistle', 'To guide Timothy on sound doctrine, order in the church and the qualifications of leaders.']],
  ['2TI', ['Paulo, preso pela última vez', 'Timóteo', 'c. 66–67 d.C.', 'Epístola pastoral', 'Despedir-se e encorajar Timóteo a guardar o depósito, pregar a Palavra e suportar as aflições.'],
    ['Paul, in his last imprisonment', 'Timothy', 'c. AD 66–67', 'Pastoral epistle', 'To say farewell and urge Timothy to guard the deposit, preach the Word and endure hardship.']],
  ['TIT', ['Paulo', 'Tito, em Creta', 'c. 62–64 d.C.', 'Epístola pastoral', 'Orientar Tito a estabelecer líderes e ensinar a conduta que convém à sã doutrina e à graça.'],
    ['Paul', 'Titus, in Crete', 'c. AD 62–64', 'Pastoral epistle', 'To guide Titus in appointing leaders and teaching conduct fitting sound doctrine and grace.']],
  ['PHM', ['Paulo', 'Filemom (e a igreja em sua casa)', 'c. 60–62 d.C. (prisão)', 'Epístola pessoal', 'Pedir que Filemom receba Onésimo, o escravo fugitivo convertido, como irmão em Cristo.'],
    ['Paul', 'Philemon (and the church in his house)', 'c. AD 60–62 (imprisonment)', 'Personal epistle', 'To ask Philemon to receive Onesimus, the converted runaway slave, as a brother in Christ.']],
  ['HEB', ['Desconhecido (propostas: Paulo, Apolo, Barnabé)', 'Cristãos de origem judaica tentados a voltar atrás', 'Antes de 70 d.C. (o templo ainda está de pé)', 'Epístola (sermão escrito)', 'Mostrar a superioridade de Cristo e da Nova Aliança — o Sumo Sacerdote e o sacrifício único — e chamar a perseverar na fé.'],
    ['Unknown (proposals: Paul, Apollos, Barnabas)', 'Jewish Christians tempted to turn back', 'Before AD 70 (the temple still stands)', 'Epistle (written sermon)', 'To show the superiority of Christ and the New Covenant — the High Priest and the single sacrifice — and call to persevere in faith.']],
  ['JAS', ['Tiago, irmão do Senhor', 'As doze tribos na dispersão (cristãos judeus)', 'c. 45–50 d.C.', 'Epístola (sabedoria)', 'Mostrar a fé viva que se prova nas obras, no falar, nas provações e no trato com o próximo.'],
    ['James, the Lord\'s brother', 'The twelve tribes in the dispersion (Jewish Christians)', 'c. AD 45–50', 'Epistle (wisdom)', 'To show living faith proved in works, speech, trials and how we treat others.']],
  ['1PE', ['Pedro (com Silvano)', 'Cristãos dispersos na Ásia Menor', 'c. 62–64 d.C.', 'Epístola', 'Encorajar os que sofrem: nascidos de novo para uma viva esperança, povo santo, chamados a seguir os passos de Cristo.'],
    ['Peter (with Silvanus)', 'Christians scattered in Asia Minor', 'c. AD 62–64', 'Epistle', 'To encourage those who suffer: born again to a living hope, a holy people, called to follow Christ\'s steps.']],
  ['2PE', ['Pedro', 'Os mesmos leitores da primeira carta', 'c. 65–68 d.C.', 'Epístola', 'Firmar os crentes no conhecimento de Cristo e na Palavra profética contra os falsos mestres.'],
    ['Peter', 'The same readers as the first letter', 'c. AD 65–68', 'Epistle', 'To establish believers in the knowledge of Christ and the prophetic Word against false teachers.']],
  ['1JN', ['João, segundo a tradição', 'Igrejas da Ásia Menor', 'c. 85–95 d.C.', 'Epístola', 'Dar segurança da vida eterna e mostrar as marcas de quem é nascido de Deus: crer, amar e andar na luz.'],
    ['John, by tradition', 'Churches in Asia Minor', 'c. AD 85–95', 'Epistle', 'To give assurance of eternal life and show the marks of those born of God: believing, loving and walking in the light.']],
  ['2JN', ['"O presbítero", João, segundo a tradição', '"A senhora eleita e seus filhos" (uma igreja local)', 'c. 85–95 d.C.', 'Epístola', 'Andar na verdade e no amor e não acolher quem nega que Jesus veio em carne.'],
    ['"The elder", John, by tradition', '"The elect lady and her children" (a local church)', 'c. AD 85–95', 'Epistle', 'To walk in truth and love and not welcome those who deny that Jesus came in the flesh.']],
  ['3JN', ['"O presbítero", João, segundo a tradição', 'Gaio', 'c. 85–95 d.C.', 'Epístola pessoal', 'Elogiar a hospitalidade de Gaio aos obreiros e repreender a atitude de Diótrefes.'],
    ['"The elder", John, by tradition', 'Gaius', 'c. AD 85–95', 'Personal epistle', 'To commend Gaius\'s hospitality to workers and rebuke Diotrephes\'s attitude.']],
  ['JUD', ['Judas, irmão de Tiago', 'Cristãos ameaçados por falsos mestres', 'c. 65–80 d.C.', 'Epístola', 'Exortar a batalhar pela fé entregue aos santos e a se guardar no amor de Deus.'],
    ['Jude, brother of James', 'Christians threatened by false teachers', 'c. AD 65–80', 'Epistle', 'To urge readers to contend for the faith delivered to the saints and keep themselves in God\'s love.']],
  ['REV', ['João, no exílio em Patmos', 'As sete igrejas da Ásia', 'c. 95 d.C.', 'Profecia apocalíptica (em forma de carta)', 'Revelar Jesus Cristo vitorioso, chamar as igrejas à fidelidade e mostrar o fim: novo céu, nova terra e Deus com o seu povo.'],
    ['John, in exile on Patmos', 'The seven churches of Asia', 'c. AD 95', 'Apocalyptic prophecy (in letter form)', 'To reveal Jesus Christ victorious, call the churches to faithfulness and show the end: a new heaven, a new earth and God with His people.']],
];

const BY_OSIS = new Map(ROWS.map(([osis, pt, en]) => [osis, { pt, en }]));

/** A ficha do livro no idioma do aplicativo. */
export function bookIntro(osis: string): BookIntro | null {
  const row = BY_OSIS.get(osis);
  if (!row) return null;
  const [author, audience, date, genre, purpose] = getLang() === 'en' ? row.en : row.pt;
  return { author, audience, date, genre, purpose };
}

/** A ficha em Markdown simples, para os estudos e as análises. */
export function bookIntroMarkdown(osis: string): string {
  const b = bookIntro(osis);
  if (!b) return '';
  const en = getLang() === 'en';
  // ponto final só quando falta ("d.C." já termina em ponto); uma linha por item
  const end = (v: string) => (/[.!?)]$/.test(v) ? v : `${v}.`);
  return [
    `**${en ? 'Author' : 'Autor'}:** ${end(b.author)}`,
    `**${en ? 'First readers' : 'Destinatários'}:** ${end(b.audience)}`,
    `**${en ? 'Date' : 'Data'}:** ${end(b.date)}`,
    `**${en ? 'Genre' : 'Gênero'}:** ${end(b.genre)}`,
    `**${en ? 'Purpose' : 'Propósito'}:** ${end(b.purpose)}`,
  ].join('\n\n');
}
