# Dailyo

**Português · [English](README.md)**

O Dailyo é um estruturador de rotina semanal para Android. Reserve um bloco de tempo para cada atividade e repita-o nos dias que escolher. Você pode visualizar um dia por vez ou comparar os sete dias na grade da semana.

## Instalação no Android

1. Baixe o **APK assinado do Dailyo** na página de [versões](https://github.com/Wawrzenieck/dailyo/releases/latest) pelo celular.
2. Abra o APK. Se o Android pedir permissão, permita a instalação pelo navegador ou gerenciador de arquivos usado.
3. Abra o **Dailyo** e siga a apresentação ou comece com a rotina em branco.

O Dailyo requer Android 8.0 (API 26) ou superior e Android System WebView atualizado. O app funciona offline e salva a rotina no aparelho.

## Como funciona

- Toque em **+** para criar um bloco. Defina início e fim, escolha um ou mais dias e selecione uma categoria. Você pode acrescentar uma descrição opcional abaixo do título.
- Toque em um bloco para editar seus horários, duplicá-lo em outros dias ou removê-lo. Um bloco pode atravessar a meia-noite. O Dailyo avisa se houver conflito antes de salvar.
- Arraste o bloco pelo controle de seis pontos ou toque nele para escolher a posição em qualquer dia. Mover um bloco recorrente altera só a ocorrência escolhida. O Dailyo mostra os novos horários e pede confirmação se precisar atrasar outros blocos para abrir espaço.
- Em **Categorias**, crie uma categoria com nome, cor de fundo e um entre 24 ícones animados. Você também pode editar ou excluir suas categorias.
- Abra a aba **Semana** para ver a grade com um ícone em cada bloco. Toque no nome de um dia para abrir a rotina daquele dia.
- Em **Configurações → Idioma**, siga o idioma do aparelho ou escolha português, inglês, espanhol, francês, alemão ou italiano. O Dailyo usa inglês quando o idioma do aparelho está fora dessa lista.
- Em **Configurações → Backup da rotina**, salve um arquivo JSON ou envie uma cópia pelo menu de compartilhamento do Android. O backup inclui descrições e categorias personalizadas. Você pode restaurar arquivos do Dailyo 1.0.0, com confirmação antes de substituir a rotina atual.

## Família visual

Base grafite, bordas iluminadas em duas direções, dock flutuante e movimentos curtos formam a linguagem comum de Liquid Glass em [glass.css](dist/glass.css). Os reflexos azuis, o detalhe âmbar e o símbolo de blocos empilhados dão identidade ao Dailyo em [style.css](dist/style.css).

## Compilação no Windows

Instale o JDK 17, a plataforma Android SDK 35, o Android SDK Build-Tools 35.0.0 e o PowerShell 7. Configure JAVA_HOME e ANDROID_HOME com as respectivas pastas de instalação. Na raiz do repositório, execute o comando abaixo.

    pwsh -File ./build.ps1

O script gera um APK sem assinatura em build/Dailyo-unsigned.apk. Para gerar um APK instalável, configure DAILYO_STORE_PASSWORD e execute o mesmo comando com -Keystore e -KeyAlias usando sua própria chave. Uma atualização precisa ter a mesma assinatura da cópia que já está instalada.

A interface em dist/ funciona offline no Android WebView. A camada em android/ cuida do idioma do sistema, do compartilhamento e da seleção de arquivos. A fonte Manrope é distribuída sob a [SIL Open Font License](dist/fonts/OFL.txt).
