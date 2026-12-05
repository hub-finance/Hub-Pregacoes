import type { IconName } from '../../components/Icon';
import { HAS_RHEMA } from '../../core/edition';

/*
 * Os tópicos da Ajuda. Ficam fora do componente para servir também ao manual
 * em página única (`public/manual.html`), gerado por `scripts/build-manual.mjs`
 * a cada build — assim o manual nunca fica para trás da Ajuda.
 * Aqui só texto: nada que dependa de React ou do navegador.
 */

export interface Topic {
  icon: IconName;
  title: string;
  steps: Array<string | { to: string; label: string; text: string }>;
}

/**
 * Ajuda — o manual dentro do próprio aplicativo.
 * Escrito em linguagem direta: o usuário está com o tablet na mão, não lendo
 * documentação técnica.
 */
export const TOPICS: Topic[] = [
  {
    icon: 'download',
    title: 'Instalar no tablet ou no celular (Android)',
    steps: [
      'Abra o endereço do aplicativo no Chrome.',
      'Toque no menu do navegador (⋮) e escolha "Instalar aplicativo" ou "Adicionar à tela inicial".',
      'Assim, o Farol da Palavra passa a abrir em tela cheia, com ícone próprio, como um aplicativo comum.',
      'Depois de instalado, vá em Configurações › Traduções › "Baixar para uso offline". A partir daí a Bíblia inteira funciona sem internet. Referências cruzadas, dicionário teológico e guias já ficam guardados na instalação.',
    ],
  },
  {
    icon: 'download',
    title: 'Usar no iPhone ou no iPad',
    steps: [
      'Abra o endereço do aplicativo no Safari. No iPhone e no iPad é o Safari que instala aplicativos na tela de início.',
      'Toque no botão Compartilhar (o quadrado com a seta para cima) e escolha "Adicionar à Tela de Início". Confirme em Adicionar.',
      'Abra pelo ícone que apareceu na tela de início — e não mais pelo Safari. É essa a diferença que faz o iPhone tratar o Farol da Palavra como aplicativo: tela cheia, e os seus dados protegidos da limpeza que o Safari faz em sites sem uso.',
      'Logo depois de instalar, vá em Configurações › Traduções › "Baixar para uso offline". Sem isso a Bíblia precisa de internet.',
      'Faça o backup de vez em quando: Configurações › Backup e privacidade › "Salvar no Google Drive". É a garantia contra perder o que você fez.',
      'Para importar apostilas e sermões, tenha os arquivos no app Arquivos ou no iCloud Drive; o botão Importar abre direto neles.',
      'Se a exportação em PDF não abrir, é o bloqueio de pop-up do Safari: Ajustes › Safari › desligue "Bloquear Pop-ups", ou use Markdown/TXT.',
      'Em iPad com iOS anterior ao 16.4, a tela pode apagar durante a pregação. Ajustes › Tela e Brilho › Bloqueio Automático › Nunca, enquanto estiver pregando.',
      'O passo a passo em PDF, com QR Code, está no alto desta página: "Manual de instalação — iPhone e iPad" › Baixar PDF. É o arquivo para enviar a quem vai instalar.',
      'O aplicativo ainda não foi testado em aparelho da Apple — foi feito e verificado no Android. Se algo se comportar diferente, é bom avisar.',
    ],
  },
  {
    icon: 'download',
    title: 'Aplicativo Android (APK) — independente do navegador',
    steps: [
      'Além da instalação pelo navegador, existe o APK: o mesmo aplicativo, mas com armazenamento próprio. Limpar os dados do Chrome não afeta nada dentro dele.',
      'O APK é gerado no GitHub e sai como versão (Release) do projeto, em arquivo .apk direto, sem zip: abra a versão mais recente em "Releases" e toque no arquivo da sua edição para baixar e instalar.',
      'Cada versão traz dois arquivos: farol-da-palavra.apk é a edição completa (v1.0) e farol-da-palavra-2.0.apk é a edição 2.0, com menos abas. São dois aplicativos separados: podem ficar instalados juntos, cada um com os próprios dados, e um não substitui o outro.',
      HAS_RHEMA
        ? 'Este aqui é a edição completa. Confira o número em Configurações › Sobre: começa com v1.0.'
        : 'Este aqui é a edição 2.0. Confira o número em Configurações › Sobre: começa com v2.0.',
      'Baixe no tablet e toque no arquivo para instalar. O Android vai pedir permissão para instalar de fora da loja — é normal, porque não passa pela Play Store.',
      'Atenção: as duas instalações NÃO compartilham dados. Um sermão escrito no aplicativo não aparece na versão do navegador, e vice-versa. Para levar de uma para a outra, exporte a cópia de um lado e restaure do outro.',
      'Em Configurações › Backup o app diz em qual das duas você está.',
      'No APK a atualização não entra sozinha: quando sai uma versão nova, aparece "Nova versão disponível" no alto. Toque em Atualizar, leia o aviso de Atenção e baixe a versão.',
      'Antes de atualizar, faça o backup (Configurações › Backup e privacidade › Salvar no Google Drive). Instale sempre por cima: desinstalar o aplicativo apaga tudo o que está nele.',
      'O aviso só oferece a mesma edição que está instalada: a completa (v1.0) atualiza para a completa, e a 2.0 para a 2.0. O passo a passo está no PDF "Como atualizar sem perder nada", no alto desta página.',
    ],
  },
  {
    icon: 'reset',
    title: 'Atualizar para a versão mais nova',
    steps: [
      'A atualização é automática: quando há versão nova, aparece um aviso "Nova versão disponível" no alto da tela. Toque em Atualizar.',
      'Se você ignorar o aviso, a atualização entra sozinha na próxima vez que abrir o aplicativo.',
      'Se quiser forçar: feche o aplicativo por completo (retire-o dos apps recentes) e abra de novo.',
      'Nada do que você criou se perde numa atualização — anotações, sermões e favoritos ficam no aparelho.',
      'Depois de cada atualização abre, uma vez, a tela "Novidades desta versão" com o que mudou. Para ver de novo: Configurações › Sobre › Novidades.',
      'Isso vale para a instalação pelo navegador. No aplicativo Android (APK) o aviso também aparece, mas atualizar é baixar e instalar a versão nova por cima — veja o tópico do APK.',
    ],
  },
  {
    icon: 'book',
    title: 'Ler a Bíblia',
    steps: [
      'Toque na pílula com o nome do livro para trocar de livro ou capítulo. Ela acompanha a rolagem, e a mesma pílula está no fim do capítulo — não é preciso voltar ao topo.',
      'A escolha tem três passos: livro, capítulo e versículo. No terceiro, "Abrir o capítulo inteiro" é o primeiro botão — escolher o versículo é opcional, e serve para começar a leitura já nele, com liberdade de subir e descer dali.',
      'Quem já sabe o endereço pula os três passos: escreva a referência inteira no campo de filtrar — "Jo 3:16", "Sl 23:1", "1co 13:4" — e toque no atalho "Ir para".',
      'O botão ao lado troca a tradução; ali também se liga a comparação lado a lado com uma segunda versão.',
      'Use "Aa" para ajustar tamanho da letra, espaçamento, largura da coluna, tema e alinhamento.',
      'Em "Aa" (ou em Configurações) há quatro tipos de letra: Serifada clássica, Lora (serifada elegante), Sem serifa moderna e Source Sans (sem serifa, bem legível). Todas funcionam sem internet.',
      'Leitura imersiva: ao começar a rolar, o menu lateral e as barras somem de cena e a tela fica só com o texto. Um toque em qualquer espaço em branco traz tudo de volta; outro toque esconde. Rolar para cima também traz. Tocar no versículo continua sendo selecionar o versículo.',
      'Sem o menu lateral, o botão de três traços no alto abre o menu inteiro. Se preferir as barras sempre à vista, desligue em "Aa" › Leitura imersiva.',
      'O menu segue o caminho do pregador: Ler (Bíblia, Dicionário, Favoritos, Anotações), Preparar (Assistente, Centro de Estudos, Gerador, Guias), Ensinar (Cursos, Rhema, Escola) e Pregar (Modo Pregação, Plano, Gerar e Exportar). No alto ficam a busca e "Continuar lendo"; embaixo, o seu cartão, com o tema e as configurações. No celular, o botão dourado + da barra de baixo cria uma mensagem, um estudo, uma pergunta ao assistente ou uma anotação.',
      'No tablet e no computador, a setinha ao lado do farol "Farol da Palavra", no alto do menu lateral, recolhe o menu e deixa só os ícones — sobra mais largura para o texto e para o painel de comentários. Pare o dedo ou o mouse sobre um ícone para ver o nome. A outra setinha abre o menu de novo, e o app lembra a sua escolha.',
      'São oito temas: Claro, Sépia, Institucional (claro com menu azul), Noite azul, Ministerial (azul-marinho), Marinho e ouro, Preto e Preto e amarelo. O botão de tema, no alto, passa por eles em ordem — do papel ao mais escuro. A escolha completa fica em Configurações › Aparência e leitura. O Preto é para ler à noite: fundo preto com os ícones em azul, e as letras e os botões em relevo leve. O Marinho e ouro tem a moldura em azul-marinho, o conteúdo em branco para ler e os destaques em dourado; o Preto e amarelo, fundo preto com os ícones, destaques e botões em amarelo.',
      'Nos Salmos, o título ("Salmo de Davi, quando fugia de Absalão, seu filho") aparece acima do salmo, em itálico, separado do versículo 1 — como nas Bíblias impressas. Vale também para as traduções que você importou: o app separa o título sozinho, uma vez, sem mexer no texto.',
      'Toque em um versículo para selecioná-lo. Toque em outros para selecionar vários de uma vez.',
      'Com o versículo selecionado aparece a barra de ações: destacar, favoritar, anotar, compartilhar, copiar, ou criar um estudo e um sermão já a partir daquele texto.',
      'Nas abas Comentários e Referências, toque num versículo para lê-lo ali mesmo, no painel (ou na folha, no celular): abre o capítulo com o trecho destacado, como na busca. "Voltar" retorna à lista no mesmo ponto; "Abrir no leitor" leva até ele. No comentário, as referências que dá para tocar aparecem sublinhadas.',
    ],
  },
  {
    icon: 'search',
    title: 'Buscar no texto',
    steps: [
      'Toque num resultado para ver o capítulo: o versículo encontrado já vem marcado, e você pode tocar em outros para juntar. Embaixo: Copiar, Enviar e "Levar para mensagem ou estudo" (mensagem nova no Gerador, estudo novo no Centro de Estudos, ou acrescentar a um que você já tem). O texto vem da sua Bíblia.',
      'Palavra solta: encontra todos os versículos que a contenham.',
      'Várias palavras: traz os versículos em que todas aparecem.',
      'Expressão exata: coloque entre aspas — "não temas" — ou ligue o filtro "Frase exata".',
      'Referência: digite "João 3:16", "1co 13" ou "Sl 23:1-6" e um atalho leva direto à passagem.',
      'Dá para restringir a busca ao Antigo Testamento, ao Novo, ou a um livro específico.',
    ],
  },
  {
    icon: 'highlighter',
    title: 'Marcações, favoritos e anotações',
    steps: [
      'Marcações são grifos coloridos por tema: Promessas, Fé, Cura, Liderança, Creme e outros. Você pode criar categorias suas em Configurações.',
      'Favoritos guardam o versículo com categoria e uma observação sua.',
      'Ao compartilhar um versículo como imagem, escolha a cor do fundo logo abaixo da prévia: Noite, Papel, Sépia, Azul, Oliveira, Púrpura ou Vinho. A escolha fica guardada para as próximas.',
      'Anotações podem nascer de um versículo ou ser livres, e ficam ligadas ao texto para sempre.',
      'Na Bíblia, o botão redondo no canto inferior direito abre o bloco de anotações flutuante: uma janelinha por cima do texto, para escrever enquanto ouve a pregação sem sair do capítulo. Arraste pela barra do alto, puxe o canto para aumentar, e feche no X.',
      'O bloco salva sozinho — não existe botão de salvar. O botão do livrinho escreve a referência do capítulo aberto no meio do texto; o "+" guarda a anotação e abre uma folha em branco. Ele lembra onde estava e continua de onde parou na próxima vez.',
      { to: '/favoritos', label: 'Abrir favoritos', text: 'Tudo o que você marcar aparece reunido nas telas próprias.' },
    ],
  },
  {
    icon: 'sermon',
    title: 'Gerador — preparar um sermão',
    steps: [
      'O Gerador (antigo "Sermões") é o espaço de preparação ministerial. O sermão é montado em blocos: Seção (o subtítulo com o filete), Parágrafo, Destaque (o quadro que chama a atenção), Citação bíblica e Lista.',
      'O sermão novo abre em branco. Toque em "Acrescentar" e escolha o que vai usar: Texto principal, Introdução, Desenvolvimento, Aplicações, Conclusão, Apelo — ou um bloco solto. Nada vem pronto na tela, e o sermão que não tem introdução não fica com uma caixa vazia.',
      'A barra no alto formata o trecho que você selecionou: negrito, itálico, sublinhado e cor. O botão de girar limpa a formatação.',
      'Cada bloco tem os seus botões: trocar o tipo, subir, descer, inserir outro abaixo e excluir. No fim da página, a barra acrescenta um bloco novo do tipo que você escolher.',
      'No bloco Citação bíblica, escreva a referência e toque em "Trazer texto": o versículo vem do próprio aplicativo, com a referência por baixo. O texto bíblico nunca é digitado pelo sistema.',
      'Enter abre um bloco novo; Shift+Enter quebra a linha dentro do mesmo bloco.',
      'O "Texto principal" também vive dentro do painel: escolha-o no "Acrescentar", escreva a referência e toque em "Trazer texto". É essa primeira citação que aparece como subtítulo do sermão na lista e na abertura do Modo Pregação.',
      'O sermão inteiro vive nesse painel único: não há mais campo separado de Texto principal nem de Observações. O que você quiser comentar entra como um bloco, no lugar onde faz sentido. O que já estava escrito nesses campos foi trazido para dentro do sermão.',
      'O sermão salva sozinho enquanto você escreve — não existe botão de salvar.',
      'No menu "…" você exporta em Markdown, TXT ou PDF, compartilha, ou exclui. O PDF sai com o mesmo desenho da tela: título, filetes, destaques e citações.',
      'No Modo Pregação, cada Seção vira um passo, e o destaque continua destacado no púlpito.',
    ],
  },
  {
    icon: 'upload',
    title: 'Importar um sermão que já está pronto',
    steps: [
      'PDF ou Word já guardado vira HTML: abra o arquivo e toque em "HTML", na barra dele. Escolha as cores (Azul e dourado, Vermelho e preto, Vinho e creme ou Preto e dourado — escuro, com o botão ◐ na folha de apostila para trocar entre claro e escuro; impresso sai sempre claro) e o formato: mensagem por tópicos, Aula — folha de apostila (a folha corrida com relógio, cronômetro 40/45/50, tópicos, marcar onde parou e A−/A+) ou apostila A4. Os títulos do arquivo viram os tópicos e os subtítulos, os assuntos de cada um (no PDF, pelo tamanho e pelo negrito da letra; no Word, por Título 1 e Título 2 ou pelo negrito) — o texto continua o seu, e o HTML entra como um item novo na mesma aba; o original fica onde estava. PDF escaneado (foto da página) não tem texto para transformar.',
      'Na mensagem em HTML, A− e A+ mudam o texto, o título e os tópicos juntos. O cronômetro abre com a meta do Modo Pregação (a mesma do "45 min ▾").',
      'Mensagem em HTML: o Gerador, o Centro de Estudos, o Rhema, Cursos e a Escola de Ministros também aceitam a mensagem montada em HTML — por tópicos (com menu, "Próximo", marcar onde parou e cronômetro) ou como página A4. Ela abre e funciona dentro do app, também no Modo Aula: toque e vá aonde quiser na mensagem. A marca de onde parou vale enquanto a mensagem está aberta.',
      'Para imprimir ou levar em PDF: na barra do arquivo, "PDF" monta o arquivo em azul-marinho e dourado, um tópico por página (no aplicativo Android ele vai para a pasta Documentos). No navegador há também "Imprimir", com o visual de impressão da própria mensagem.',
      'Serve para o sermão que você já escreveu em PDF ou no Word e não quer digitar de novo.',
      'Sermões › botão Importar › escolha o arquivo. O título vem do nome do arquivo e pode ser trocado.',
      'O documento é exibido exatamente como foi feito — fontes, negritos, títulos, tabelas e quebras de página. Nada é convertido para texto simples.',
      'Ele entra na sua lista de sermões como qualquer outro: recebe categoria, etiquetas, e aparece na Biblioteca Ministerial.',
      'Abaixo do documento fica o painel de blocos, em branco: é ali que você escreve o que quer acrescentar ao material importado.',
      'No Modo Pregação, o documento ocupa a tela com o cronômetro por cima, e você ainda pode abrir a Bíblia ao lado.',
      'Formatos aceitos: PDF e Word .docx, até 35 MB. O .doc antigo não abre — no Word, use "Salvar como" para .docx ou PDF.',
      'O arquivo fica guardado no aparelho e funciona offline. Ao excluir o sermão, o arquivo vai junto.',
    ],
  },
  {
    icon: 'study',
    title: 'Rhema — estudos e apostilas',
    steps: [
      'A aba Rhema guarda duas coisas: os estudos que você escreve aqui dentro e as apostilas que você já tem prontas em PDF.',
      'O estudo escrito aqui é montado em seções, num painel só. Toque em "Acrescentar seção" e escolha o que quer usar: Texto principal, Introdução, Desenvolvimento, Aplicações, Conclusão ou uma Seção livre com o título que você der. Use quantas quiser, na ordem que quiser, e mova ou apague cada uma pelas setas e pelo × do cabeçalho dela.',
      'Os estudos escritos antes desta mudança abrem com o mesmo conteúdo, já convertido em seções — inclusive o que estava em "Comentários", que vira uma seção com esse nome.',
      'Rhema › Importar › escolha o arquivo. Cada apostila entra como um item da lista, com categoria e etiquetas suas.',
      'A apostila é exibida exatamente como foi feita — fontes, imagens, quadros e quebras de página. Nada é convertido.',
      'O botão "Modo Aula" abre a apostila em tela cheia com a Bíblia à esquerda e o material à direita: é a tela para dar aula. O botão de dividir fecha a Bíblia quando você quiser só estudar.',
      'A linha entre as duas colunas é arrastável: puxe para o lado para dar mais espaço à apostila ou à Bíblia. A posição fica gravada para as próximas vezes.',
      'A Bíblia ao lado é a Bíblia inteira, não um resumo: abre onde você parou de ler, troca de livro pelo nome no alto do painel, troca de tradução no botão da sigla, mostra as suas marcações e deixa marcar, favoritar e copiar versículo ali mesmo — o que você faz ali aparece no leitor, e o que fez no leitor aparece ali.',
      'Os botões A- e A+ da barra de baixo aumentam a página da apostila; os do lado da Bíblia mudam só a letra dela. Cada lado tem o seu, e os dois ficam gravados.',
      'O botão de esquadro apara as margens brancas da folha: como a apostila é A4 e quase um quarto da largura é margem, a letra fica cerca de 25% maior sem precisar ampliar nada. Se alguma página aparecer cortada, toque nele de novo para ver a folha inteira.',
      'A barra de baixo se recolhe sozinha depois de três segundos parada, e some na hora quando você começa a rolar o material. Um toque no documento traz de volta; outro toque recolhe. Recolhida, fica um risquinho no rodapé — toque nele e ela volta.',
      'No Modo Aula há cronômetro e a tela não apaga sozinha, igual ao Modo Pregação.',
      'Você pode escrever suas observações, vincular versículos e criar anotações sobre a apostila — o material continua intacto, o que é seu fica separado.',
      'Formatos aceitos: PDF e Word .docx, até 35 MB cada. As páginas são desenhadas conforme você rola, então apostilas de 60 páginas abrem sem travar.',
    ],
  },
  {
    icon: 'school',
    title: 'Escola de Ministros',
    steps: [
      'A aba Escola de Ministros funciona como o Rhema, com as apostilas da Escola guardadas à parte: o que você importa aqui não aparece no Rhema, e o do Rhema não aparece aqui.',
      'Toque em Importar e escolha a apostila em PDF ou Word. Ela abre pronta, com o título de dentro do arquivo.',
      'Toque em "Modo Aula" para dar a aula: a apostila em tela cheia, com a Bíblia ao lado — a mesma tela do Rhema, com a busca dentro da apostila, as anotações e os versículos vinculados.',
      { to: '/escola', label: 'Abrir a Escola de Ministros', text: 'A Escola está no menu, no grupo Ensinar.' },
    ],
  },
  {
    icon: 'folder',
    title: 'Centro de Estudos — material de apoio',
    steps: [
      'O Centro de Estudos, acima de Cursos, guarda o material de apoio para estudar e preparar a pregação: apostilas, estudos e mensagens prontas.',
      'Centro de Estudos › Importar › escolha o arquivo. Aceita PDF, Word e HTML (por tópicos ou página A4). Ou toque em "Novo" e escreva o estudo no app.',
      'Com o material aberto, a lupa procura dentro dele, e "Modo Aula" abre em tela cheia com a Bíblia ao lado, como no Gerador e nos Cursos.',
      'O que está no Centro de Estudos fica só nele: não se mistura com os Cursos nem com as outras abas.',
    ],
  },
  {
    icon: 'library',
    title: 'Cursos — o material das aulas',
    steps: [
      'A aba Cursos guarda o material de aula que você já tem pronto: importe e ensine a partir dele, com a Bíblia ao lado.',
      'Cursos › Importar › escolha o arquivo. Aceita PDF, Word (.docx) e apresentação do PowerPoint (.pptx), até 35 MB cada.',
      'Com o material aberto, a lupa na barra do arquivo procura dentro dele. Numa apostila de sessenta páginas, ela lista os trechos com o número da página — toque num deles e a apostila salta até lá. Acentos não atrapalham: "oracao" acha "oração".',
      'O botão "Modo Aula" abre o material em tela cheia com a Bíblia à esquerda — com cronômetro, divisão arrastável e a tela que não apaga.',
      'Sobre as apresentações: o PDF e o Word saem idênticos ao original. O .pptx é reconstruído pelo aplicativo e chega perto, mas pode escorregar em algum detalhe de desenho. Se algum slide sair diferente, salve a apresentação como PDF no PowerPoint — sai igualzinho.',
      'Os devocionais que você já tinha continuam aqui, com os mesmos campos de sempre: nada se perdeu, a aba só mudou de nome.',
    ],
  },
  {
    icon: 'preach',
    title: 'Modo Pregação',
    steps: [
      'Serve para pregar com o tablet na mão: tela cheia, letra grande, poucos elementos.',
      'Abra por um sermão preparado (o caminho completo) ou direto de um capítulo, para projetar a leitura.',
      'O cronômetro fica no alto: escolha 30, 40, 45 ou 50 minutos, ou tempo livre. Fica verde dentro do tempo, âmbar nos últimos cinco minutos e vermelho quando passa, mostrando quanto passou.',
      'Tela dividida: o botão de dividir coloca a Bíblia à esquerda e a mensagem à direita. O painel acompanha a referência do ponto e destaca o versículo. No tablet as duas colunas ficam lado a lado; só no celular a Bíblia vai para cima e a mensagem para baixo, porque não cabem lado a lado.',
      'A- e A+ ajustam a letra só da pregação, sem mexer no tamanho do leitor. Com a Bíblia ao lado, ela tem o próprio A- e A+, e a linha do meio pode ser arrastada para dar mais espaço a um dos lados.',
      'A tela não apaga sozinha enquanto o Modo Pregação estiver aberto.',
    ],
  },
  {
    icon: 'lock',
    title: 'Traduções e direitos autorais',
    steps: [
      'Vêm quatro traduções em português — Almeida, Bíblia Livre, Tradução Brasileira e Almeida 1911 — mais a King James em inglês. Todas em domínio público, livres para usar.',
      'ARA, ARC, NVI, NAA, NTLH, NVT, ACF, KJA, KJF, AS21, NBV, O Livro, A Mensagem e outras têm direitos autorais e não acompanham o aplicativo — mas estão no catálogo esperando a sua cópia.',
      'Tendo o arquivo da tradução, importe por Configurações › Traduções, ou pelo próprio botão da sigla enquanto lê. O texto é gravado só neste aparelho: não sobe para lugar nenhum e não vai junto para quem instalar o app depois.',
      'Se o arquivo tiver o nome da sigla (ARA.json, NVI.json…), o app reconhece sozinho a qual tradução ele pertence — basta escolher o arquivo.',
      'Módulos do MyBible (arquivos .SQLite3) também entram, do jeito que estão. É por aí que vem uma Bíblia com números Strong, como a Bíblia+: os números são guardados junto com o texto. No Android os módulos ficam na pasta MyBible da memória interna.',
      { to: '/config', label: 'Abrir configurações', text: 'A importação aceita arquivos JSON em três formatos diferentes.' },
    ],
  },
  {
    icon: 'search',
    title: 'Palavras no original — números de Strong',
    steps: [
      'Os números de Strong dão um código a cada palavra do hebraico e do grego (H430 para "elohim", G26 para "agapē"). Com eles dá para ver qual palavra original está por trás da tradução.',
      'O léxico de Strong já vem no aplicativo: 8.674 verbetes do hebraico e 5.523 do grego, com o termo original, a transliteração, a pronúncia e a definição. Funciona sem importar nada, mas precisa de internet para carregar. Os léxicos que você importar ficam no aparelho e funcionam sem internet.',
      'Ele é em inglês — é o único com licença que permite distribuir junto. Se você tiver um léxico em português, importe o módulo (.dictionary.SQLite3) e ele passa a aparecer primeiro, antes do que vem no app.',
      'O que ainda precisa vir de fora é a Bíblia com números Strong: as traduções que acompanham o aplicativo não os trazem, porque essa marcação é trabalho editorial e não existe livre em português.',
      'Ela entra tanto como módulo do MyBible (.SQLite3) quanto como JSON — se o texto do JSON trouxer a marcação <S>430</S> depois da palavra, o app reconhece sozinho. E um JSON sem marcação nenhuma continua entrando como sempre.',
      'Bíblias e dicionários entram pelo mesmo botão, em Configurações › Traduções: o próprio arquivo diz o que é.',
      'Para consultar: toque no versículo e escolha "No original" na barra de ações. O versículo aparece palavra por palavra; toque numa palavra para ver a definição.',
      'A ação "No original" só aparece quando a tradução aberta tem números Strong.',
      { to: '/config', label: 'Abrir configurações', text: 'Os dicionários importados ficam listados junto com as traduções.' },
    ],
  },
  {
    icon: 'sparkle',
    title: 'Estudo guiado — a IA como apoio',
    steps: [
      'A IA é um suporte, como um comentário bíblico ou uma enciclopédia que você consulta. Ela não substitui a oração, a meditação na Palavra, a direção do Espírito Santo nem o seu discernimento. Ela pesquisa e organiza; quem interpreta, decide e prega é você.',
      'A ordem de autoridade é sempre esta: primeiro a Escritura, depois o seu discernimento e a sua responsabilidade como pregador, depois o contexto da sua igreja. O que a IA escreve é sugestão, nunca revelação, doutrina fechada ou orientação pastoral definitiva.',
      'A IA pode errar. Confira cada afirmação com o texto bíblico antes de levar ao púlpito, principalmente o que ela diz sobre palavras no hebraico e no grego.',
      'A IA é orientada a ficar dentro da Bíblia e da sã doutrina: não usa livros fora do cânon como base, não especula sobre o mundo espiritual além do que o texto diz e não entra em numerologia, códigos ocultos, misticismo ou teorias sem fundamento. Onde a Escritura se cala, ela deve dizer que se cala. Se ainda assim aparecer algo estranho, descarte e toque em "Gerar novamente".',
      'As análises disponíveis são: exegese do versículo, exegese do capítulo inteiro, contexto histórico, temas relacionados, referências cruzadas, perguntas de estudo e estrutura de estudo.',
      'A Exegese é a mais completa: compara o texto nas traduções que você tem instaladas, traz as palavras-chave no original (com transliteração e número Strong), a gramática, a estrutura literária, o contexto histórico e literário, a teologia bíblica e sugestões de aplicação pastoral.',
      'Nas palavras do original, a IA é orientada a não tirar doutrina só da raiz da palavra: o sentido vem do uso no contexto. Nas referências cruzadas, ela explica por que cada texto se liga ao outro.',
      'Quando houver debate entre estudiosos ou incerteza, ela é orientada a dizer, e pode discordar de uma afirmação sua quando houver base bíblica para isso.',
      'O texto bíblico exibido vem sempre do repositório local (a tradução que você está lendo), nunca do modelo. Todo comentário gerado é identificado como tal e separado visualmente do texto sagrado.',
      'As análises são salvas no aparelho. Quando você pedir a mesma análise de novo, ela abre na hora, sem gastar a API. O botão "Gerar novamente" refaz a análise quando quiser uma versão nova.',
      'Para ativar: Configurações › IA — chaves de API. Cada uma tem o seu lugar: ChatGPT (OpenAI), Claude (Anthropic), Gemini (Google) e Groq. Cole a chave, toque em "Testar" e escolha em "IA em uso" qual vale agora. Dá para ter todas salvas e trocar sem digitar de novo. A chave da API é cobrada à parte da assinatura do ChatGPT ou do Claude; o Gemini Flash e a Groq têm plano gratuito (a Groq é muito rápida, mas escreve menos bem em português).',
      'A chave de API fica apenas no seu aparelho. Nenhum dado pessoal é enviado — só a passagem selecionada vai ao provedor para gerar o comentário.',
      'Para usar: selecione um versículo e toque em "Análise" na barra de ações. Escolha o tipo de análise e aguarde. No painel lateral (tablet) ou no painel inferior (celular), a aba "Análise" também dá acesso.',
      'Depois que a IA faz a análise (a exegese do capítulo, o contexto…), o quadro "Levar este estudo", no fim, manda para o Centro de Estudos em HTML — escolha o formato (Aula — folha de apostila, Mensagem por tópicos ou A4) e as cores — ou baixa em PDF. Os versículos citados entram com o texto da sua Bíblia.',
      'Para ir além, toque em "Aprofundar no assistente", no rodapé da aba Análise: o Assistente bíblico abre com a passagem e o pedido já preenchidos, como estudo em seções. Lá o estudo pode usar os seus materiais e virar documento — e funciona também sem IA. Confira e toque em Estudar.',
      'Sem chave de IA, a aba Análise continua mostrando as opções. As análises já salvas abrem normalmente; para gerar uma nova, o app pede a chave e leva a Configurações.',
      'As referências sugeridas pelo modelo são validadas contra o cânon antes de aparecer — se o modelo inventar uma referência que não existe, ela não aparece.',
      { to: '/config', label: 'Abrir configurações', text: 'Cadastre as chaves em Configurações › IA — chaves de API.' },
    ],
  },
  {
    icon: 'sparkle',
    title: 'Assistente bíblico',
    steps: [
      'Uma conversa de estudo com a IA, na linha da Palavra da Fé: você escreve o que quer ("Analise Romanos 5:1", "Qual o significado de pistis?", "Prepare uma pregação sobre justiça pela fé") e ela escolhe o caminho — explicação curta, estudo de palavra, exegese, doutrina, comparação ou esboço de pregação.',
      'A Escritura vem primeiro. A IA segue a ordem texto → contexto → língua original → exegese → teologia bíblica → Cristo → Nova Aliança → doutrina → aplicação, distingue justificação, santificação e glorificação, e separa o que o texto diz, o que a interpretação sugere, o que a doutrina conclui e o que a aplicação propõe.',
      'Junto com o pedido, o aplicativo manda à IA o que já está no aparelho: o texto bíblico das passagens citadas, o léxico de Strong (inclusive os que você importou), o dicionário teológico, a tipologia, as referências cruzadas e, se houver, a sua base doutrinária. Assim ela trabalha sobre material conferível, e não de memória.',
      '"Conferir interpretação" faz uma auditoria exegética: cole uma interpretação ou um trecho da sua mensagem e a resposta vem em quatro partes — o que está correto, o que precisa ser ajustado, por quê, e a leitura mais bem sustentada pelo texto.',
      'A profundidade pode ficar automática ou ser escolhida: objetiva ou profunda. A passagem em foco é opcional; "Onde parei" usa o capítulo em que você parou de ler.',
      'Direto do leitor: toque no versículo › Análise › "Aprofundar no assistente". O assistente abre com a passagem, o pedido e o estudo sistemático já escolhidos; confira e toque em Estudar.',
      'Para construir um trabalho, escolha no começo o que vai fazer: estudo sistemático, folha de apoio ou resumo. A folha de apoio é para acompanhar a aula: texto-base, ideia central, pontos com os versículos, Cristo e a Nova Aliança, perguntas para refletir e espaço para anotar — sem estrutura de pregação, sem apelo. Converse e refine; quando estiver bom, toque em "Montar documento": ele usa o texto da conversa como está, sem chamar a IA de novo, para não perder o que já ficou bom.',
      'No documento você vê como fica, edita o texto de cima a baixo num campo só e pode pedir um ajuste à IA ("deixe a introdução mais curta"). Se quiser juntar várias respostas num texto corrido, toque em "Redigir com a IA". "Desfazer" volta a versão anterior.',
      'Para levar para fora: Baixar PDF, Compartilhar PDF (WhatsApp, e-mail, Drive) ou Word. No APK o arquivo fica em Documentos. Os versículos citados podem entrar no fim com o texto da sua Bíblia. O arquivo sai limpo, só com o seu título e o seu texto.',
      HAS_RHEMA
        ? 'O documento também segue para o Gerador (mensagem) ou para o Rhema (estudo), e "Personalizar no Gerar e Exportar" abre com capa, tema e sumário.'
        : 'O documento também segue para o Gerador (mensagem), e "Personalizar no Gerar e Exportar" abre com capa, tema e sumário.',
      'Gerar em HTML, no fim do documento: escolha as cores (Azul e dourado, Vermelho e preto, Vinho e creme ou Preto e dourado — escuro, com o botão ◐ na folha de apostila para trocar entre claro e escuro; impresso sai sempre claro) e o formato — mensagem por tópicos (como no Gerador), Aula — folha de apostila (folha corrida com relógio, cronômetro e tópicos) ou apostila em página A4 — e toque em "Gerar e abrir". Ela vai para o Centro de Estudos (ou para a aba que você escolher) e abre no Modo Pregação e no Modo Aula, com a Bíblia ao lado. Os versículos marcados entram logo depois de onde são citados, com o texto da sua Bíblia. "Baixar HTML" guarda o arquivo para enviar.',
      'A letra das respostas e do documento se escolhe em "Letra", no alto da tela do assistente (ou em Configurações): as mesmas quatro opções da leitura, separadas dela.',
      'Dá para continuar a conversa: cada nova pergunta leva as respostas anteriores. As conversas ficam salvas no aparelho, em "Conversas". Para guardar de vez, use "Salvar como anotação" — a anotação entra no backup.',
      'As referências da resposta só viram toque quando existem de fato na sua tradução; o toque abre o versículo ao lado (tablet) ou embaixo (celular). Referência que não existe aparece como texto comum.',
      'Funciona com ou sem IA, como o Hub Resumos. Em "Como produzir", escolha "Com IA" (usa a IA escolhida em Configurações › IA — chaves de API) ou "Sem IA — dados do aparelho". Sem chave configurada, o assistente já começa sem IA.',
      'Sem IA, nada é inventado: o estudo é montado só com o que está no aparelho — o texto da sua Bíblia, o contexto ao redor, as referências cruzadas, o léxico, o dicionário teológico, a tipologia, os guias e a sua base doutrinária —, na ordem do prompt: texto, contexto, original, dicionário, Cristo e Nova Aliança, doutrina. A interpretação e a aplicação ficam com você.',
      'Sem IA, a folha de apoio sai com texto-base, ideia central, pontos com os versículos, perguntas para refletir e espaço para anotar (sem estrutura de pregação), e o resumo traz o essencial com os textos-chave. Os versículos vêm dos dois Testamentos e de livros diferentes. O tema acha o verbete pela raiz da palavra ("santidade" traz Santidade de Deus e Santificação) e, se não estiver no dicionário, vira busca na Bíblia ("ansiedade"). Entram também a família de palavras do grego e do hebraico e, se você importou, o seu dicionário bíblico, os seus comentários e a concordância no original de uma Bíblia com Strong. "Conferir interpretação" sem IA traz os textos citados, o original, o dicionário e um roteiro de conferência para você concluir.',
      'Material: importe um livro, uma apostila, um estudo ou uma mensagem em PDF ou Word — .docx ou o .doc antigo ("Importar PDF ou Word", no pedido). O app divide em partes (capítulos, lições) e o material fica só neste aparelho. Livros escaneados também servem, desde que o PDF tenha texto: o app tira os cabeçalhos repetidos das páginas e conserta as referências mal lidas ("SI 23" vira Salmos 23; "Romanos 5. 17", "I Coríntios" também são reconhecidos). Com o material escolhido, toque em Estudar sem escrever nada, ou peça uma parte: "estude a parte 3".',
      'Sem IA, o assistente lê o material e tira, literalmente: as partes, os versículos citados (com o texto da sua Bíblia), as doutrinas que aparecem (cruzadas com o dicionário), as palavras do hebraico e do grego e as frases centrais do autor, entre aspas. Monta estudo, folha de apoio, resumo ou material para conferir. Com IA, ela recebe as partes mais ligadas ao seu pedido e separa o que o autor escreveu, a análise e a aplicação.',
      'Dois materiais juntos: com um material escolhido, o campo "Segundo material" aparece quando você tem mais de um importado. O assistente cruza os dois — primeiro os versículos que ambos citam, com uma frase de cada um; depois as doutrinas em comum; por fim o que cada um acrescenta. Quando divergem, o texto bíblico decide. Vale para estudo, folha de apoio, resumo e conferir.',
      'O nome do material não aparece no que o assistente escreve. Em "Materiais" você renomeia ou apaga. PDF escaneado como imagem não tem texto para ler; PDF digital e Word funcionam.',
      'Com IA, vale a mesma regra do Estudo guiado: é comentário, nunca Escritura. Confira com o texto antes de levar ao púlpito.',
      'Refazer: embaixo da última resposta da IA, "Refazer" pede o mesmo estudo de novo, com o mesmo material, a mesma profundidade e o mesmo objetivo. A nova resposta entra no lugar da anterior; se preferir a de antes, toque em "Voltar à versão anterior" (dá para trocar quantas vezes quiser).',
      'Letra e tamanho: no alto do assistente, "Letra" escolhe o tipo e "Tamanho" (A− / A+) aumenta ou diminui. Tocar no número volta para 100%. O tamanho vale também para a aba Estudar do Gerar e Exportar e não muda o PDF.',
      'Léxico grego e hebraico: o botão "Léxico" consulta pela palavra em português ("graça"), pela transliteração ("charis"), pelo número de Strong ("G5485") ou pela palavra no original. Ao tocar num versículo, o léxico aparece logo abaixo, com as palavras do original daquela passagem. Os números de Strong das respostas também abrem o léxico. O que está em português vem primeiro; a definição de Strong embutida, em inglês, fica fechada no fim.',
      { to: '/assistente', label: 'Abrir o assistente', text: 'O assistente está no menu, no grupo Preparar.' },
    ],
  },
  {
    icon: 'book',
    title: 'Gerar e Exportar — estudar o que foi criado',
    steps: [
      'Dentro de um documento, a aba "Estudar" mostra o texto para ler e estudar, na letra de leitura, sem a moldura da folha.',
      'Toda referência bíblica do texto vira link — "Sl 23:1", "Romanos 5:1", "Jo 10.11". Um toque abre o versículo na sua Bíblia; "Abrir no leitor" leva ao capítulo.',
      '"Tamanho" (A− / A+) no alto da aba aumenta a letra — o mesmo tamanho do Assistente bíblico.',
      'Só vira link a referência que existe na sua tradução; as demais ficam como texto. Nada muda no PDF nem no Word.',
    ],
  },
  {
    icon: 'layers',
    title: 'Guias doutrinários e a sua base doutrinária',
    steps: [
      'Os Guias Doutrinários percorrem um tema passo a passo, com textos bíblicos e verbetes do dicionário teológico. Alguns já vêm no aplicativo.',
      'Você pode importar a sua própria base doutrinária, um arquivo .json com guias: Guias Doutrinários › Importar. Os guias dela aparecem em "Da sua base", com explicação, palavras no original e aplicação.',
      'A base cresce aos poucos: cada arquivo importado depois do primeiro é somado aos guias que já estão no aparelho ("Acrescentar"). Um guia que já existe é atualizado, sem duplicar. Para tirar um guia só, abra-o e toque em "Remover este guia"; "Remover tudo" apaga a base inteira deste aparelho.',
      'A base fica só neste aparelho. Não acompanha o aplicativo, não vai para ninguém e não entra no backup. Guarde o arquivo e importe de novo em outro aparelho — o navegador e o APK não compartilham dados.',
      'Com a base importada, a exegese ganha apoio dela na seção "Leitura na linha da fé": quando o versículo ou o capítulo aparece em algum guia, esse guia orienta a leitura. O Assistente bíblico também a usa: pelas passagens do pedido (todas, não só a primeira) e pelo tema, mesmo sem versículo — "Estude a unção", "o que é a autoridade do crente". Sem IA, entra a seção "Na sua linha doutrinária" e, na folha de apoio, os pontos vêm da sua base; com IA, ela orienta a interpretação, com a Escritura acima. A Escritura continua acima da base.',
      'Para passar a base a um pastor da equipe, toque em "Compartilhar base": o arquivo sai pronto para WhatsApp, e-mail ou Drive, e ele importa do mesmo jeito.',
      '"Substituir" troca pela versão de outro arquivo; "Remover" tira a base deste aparelho. O seu arquivo original continua onde estava.',
      { to: '/guias', label: 'Abrir os guias', text: 'Os guias também estão no menu, no grupo Preparar.' },
    ],
  },
  {
    icon: 'dictionary',
    title: 'Dicionário — léxico embutido e dicionários importados',
    steps: [
      'Busque pela palavra em português ("paz", "graça"), pela transliteração ("shalom", "charis"), pelo número de Strong (H7965, G26) ou pela palavra no original (שלום, χάρις). Primeiro vem o léxico grego e hebraico, em português — o mesmo do Assistente bíblico: a palavra no original, a doutrina, as palavras parecidas com o sentido de cada uma. Os versículos abrem ao lado.',
      'Depois vem o que os seus dicionários importados dizem. Se você tiver um léxico em português (módulo .dictionary.SQLite3 do MyBible ou JSON), importe-o em Configurações.',
      'O Léxico Strong embutido (8.674 verbetes do hebraico e 5.523 do grego) é em inglês — o único com licença para vir junto com o aplicativo (domínio público, Open Scriptures, CC BY-SA). Ele aparece fechado dentro do verbete, em "Definição de Strong (original em inglês)".',
      'Os filtros no alto da tela permitem ver só um dicionário por vez, ou todos de uma vez.',
      { to: '/dicionario', label: 'Abrir dicionário', text: 'Consulte o dicionário a qualquer momento pelo menu lateral.' },
    ],
  },
  {
    icon: 'download',
    title: 'Backup dos seus dados',
    steps: [
      'Tudo o que você cria fica gravado apenas no seu aparelho. Nada é enviado para servidor nenhum.',
      'Em Configurações › Backup e privacidade o app mostra há quanto tempo você guardou uma cópia fora do aparelho. Enquanto não houver nenhuma, o aviso fica vermelho.',
      'O app também pede ao navegador que não descarte seus dados para liberar espaço — é a linha "Armazenamento protegido". Num app instalado o Chrome costuma conceder sozinho. Isso impede o Android de apagar por conta própria, mas não impede você de limpar os dados do navegador.',
      '"Salvar no Google Drive" abre a folha de compartilhamento do aparelho — escolha Drive, e-mail ou o que preferir. É a cópia que salva de verdade, porque sai do aparelho.',
      '"Baixar o arquivo" guarda no próprio aparelho: no navegador vai para a pasta Download; no aplicativo Android vai para a pasta Documentos, e o aviso na tela diz onde ficou.',
      'O app também guarda sozinho as últimas seis cópias, uma a cada poucos dias. Elas servem para desfazer um engano — apagar um sermão sem querer — e ficam dentro do próprio app: no navegador somem se você limpar os dados dele; no aplicativo Android somem se você desinstalar. Nenhuma das duas substitui a cópia no Drive.',
      'Para restaurar: pelo botão Restaurar de uma cópia da lista, ou em "Restaurar de um arquivo". Nos dois casos o estado atual é gravado antes, para haver caminho de volta.',
      `Em "O que levar na cópia" você escolhe item por item: Sermões (Gerador), Cursos, Bíblias importadas, ${HAS_RHEMA ? 'apostilas do Rhema (arquivos)' : 'arquivos importados (PDF, Word)'}, Assistente bíblico, base doutrinária, dicionários e comentários importados e configurações. Sermões e Cursos vêm desmarcados; os demais, marcados. ${HAS_RHEMA ? 'Rhema, anotações' : 'Anotações'}, marcações, planos e histórico vão sempre. Restaurar um arquivo sem sermões ou cursos não apaga os que já estão no outro aparelho. Cada item mostra o que tem e quanto ocupa, e o app lembra a sua escolha para a próxima vez.`,
      'Para passar ao notebook: deixe tudo marcado; no tablet, "Baixar o arquivo" (ou "Salvar no Google Drive"); no notebook, abra o Farol da Palavra no navegador, vá em Configurações › Backup e privacidade e toque em "Restaurar de um arquivo". As chaves de IA não vão no arquivo: digite-as de novo no notebook.',
    ],
  },
  {
    icon: 'share',
    title: 'Compartilhar o aplicativo',
    steps: [
      'Basta enviar o endereço do aplicativo para quem você quiser. Não há cadastro nem instalação de loja.',
      'Cada pessoa instala pelo Chrome e passa a ter o próprio conteúdo, separado do seu.',
      'Quando sair uma versão nova, todos recebem o aviso de atualização — não é preciso reenviar nada.',
      'As traduções livres podem ser distribuídas sem problema. Já uma tradução licenciada que você tenha importado vale só para você: não a repasse.',
    ],
  },
];
