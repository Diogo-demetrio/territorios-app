# Guia de referência — Territórios App

Este documento registra a estrutura funcional planejada e já existente do aplicativo. Ele serve como referência para manutenção, testes e futuras melhorias.

## Objetivo

Permitir que cada congregação organize cidades, territórios, endereços, mapas, visitas e designações em um ambiente separado por congregação.

## Tipos de acesso

### Público / publicador sem login

- Acessa somente pelo link público da congregação.
- Consulta cidades, territórios, endereços e mapa.
- Pode abrir a localização no Google Maps, copiar informações e usar o WhatsApp.
- Não pode alterar endereço, território ou status da visita.

### Suporte

- Entra com login próprio.
- Continua com uma experiência semelhante ao acesso público.
- Pode visualizar os endereços e alterar o status da visita.
- Não deve editar os dados cadastrais dos endereços.

### Administrador

- Entra com login próprio e fica vinculado à sua congregação.
- Pode administrar territórios, endereços, cidades, bairros, publicadores, grupos e designações conforme os módulos liberados.
- Pode cadastrar e editar endereços.
- Pode gerenciar usuários da própria congregação, respeitando as regras de segurança.
- Não deve trocar de congregação.

### Superadministrador

- É o único perfil com visão global.
- Pode acessar e alternar entre congregações.
- Pode cadastrar novas congregações, aprovar, suspender e verificar seus links públicos.
- Pode administrar usuários e configurações globais.
- Deve ser usado somente pelo responsável geral do sistema.

## Congregações e links

- Cada congregação possui um identificador interno e pode possuir um número oficial único.
- O número oficial pode ficar vazio enquanto a congregação ainda aguarda aprovação oficial.
- Cada congregação aprovada possui um `slug_publico` e um link próprio no formato `/c/<slug>`.
- Congr​​egações novas entram como `aguardando_aprovacao` e inativas.
- Somente uma congregação aprovada e ativa deve aparecer publicamente.
- Uma mesma cidade pode estar vinculada a várias congregações.

## Estrutura territorial

Fluxo principal:

`Congregação → Cidade → Bairro → Território → Endereço`

Um território pode conter vários endereços. O endereço guarda, quando disponível, latitude e longitude para o mapa e para abrir a localização externa.

## Status de endereço

Os status usados no trabalho de campo incluem:

- Novo
- Visitado
- Não visitado
- Não atendeu

O publicador consulta os dados; a alteração do status fica restrita ao perfil de suporte ou superior, conforme a regra configurada.

## KML e mapas

- Arquivos KML podem representar limites macro de congregações ou polígonos de territórios.
- O número oficial da congregação é usado como identificador quando disponível.
- Uma nova importação deve atualizar o limite correspondente, sem criar uma segunda congregação para o mesmo identificador.
- Os nomes devem incluir cidade quando necessário, por exemplo: `Central — Içara` e `Central — Balneário Rincão`.
- Cores de polígonos podem ser preservadas quando o arquivo KML fornece esse estilo; caso contrário, o aplicativo aplica a cor padrão.
- A posição dos endereços depende da qualidade das coordenadas cadastradas. O botão do mapa deve usar as mesmas coordenadas cadastradas ao abrir o Google Maps.

## Segurança e preservação de dados

- Alterações administrativas devem passar por autenticação e validação do papel do usuário.
- Dados de uma congregação não devem ser expostos a outra por engano.
- Novas funções devem ser adicionadas sem apagar ou reformatar dados existentes.
- Antes de alterações de banco, fazer backup e testar em ambiente controlado.
- Recursos novos devem começar desativados ou pendentes quando houver risco operacional, como no cadastro de uma nova congregação.

## Fluxos administrativos importantes

1. O superadministrador cadastra a congregação.
2. A congregação fica pendente e sem acesso público ativo.
3. O superadministrador confere nome, idioma, estado, número oficial e cidades.
4. Após a conferência, aprova a congregação.
5. O sistema ativa o link público exclusivo.
6. O administrador da congregação passa a cuidar dos territórios e endereços autorizados.

## Estado do planejamento

Já previsto ou implementado: perfis administrativos, links por congregação, cidades compartilháveis, mapas, KML, status de visitas, ajuda, ordenação de endereços e cadastro inicial de novas congregações para o superadministrador.

Próximas evoluções: fluxo completo para a própria congregação solicitar cadastro, vincular cidades, administrar seu link, aprovar alterações de limites e melhorar a importação/atualização de KML.

## Regra para novas mudanças

Toda melhoria deve preservar o comportamento atual, ser testada primeiro e só depois ser publicada. Alterações de dados existentes nunca devem ser feitas automaticamente sem confirmação e backup.
