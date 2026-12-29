-- Gerado por "npm run db:catalog" a partir de src/data. Não edite à mão.

begin;

insert into game.rule (key, value) values
  ('cycleSeconds', 14400),
  ('maxCycles', 6),
  ('startCoins', 400),
  ('universePrice', 250),
  ('mixedBoxPrice', 120),
  ('setBoxPrice', 260),
  ('partsPerBox', 3),
  ('winCoins', 18),
  ('loseCoins', 6),
  ('paidFightsPerCycle', 5),
  ('winsPerPilot', 3),
  ('startTrophies', 1000),
  ('auctionFeePercent', 5),
  ('auctionMinPrice', 10),
  ('auctionMaxPrice', 1000000),
  ('auctionStepPercent', 5),
  ('maxOpenAuctions', 5),
  ('maxOpenOffers', 10),
  ('maxItemsPerSide', 5),
  ('campaignBaseCoins', 80),
  ('campaignStepCoins', 20),
  ('energyBase', 14),
  ('battleVersion', 1)
on conflict (key) do update set value = excluded.value;

insert into game.anime (id, label) values
  (20, 'Naruto'),
  (21, 'One Piece'),
  (813, 'Dragon Ball Z'),
  (16498, 'Attack on Titan'),
  (101922, 'Demon Slayer'),
  (113415, 'Jujutsu Kaisen')
on conflict (id) do update set label = excluded.label;

insert into game.pilot (id, anime_id, name, rarity, cost, torso_bonus, weight) values
  (127691, 113415, 'Satoru Gojou', 'lendario', 6, 5, 6),
  (45627, 16498, 'Levi', 'lendario', 6, 5, 6),
  (40882, 16498, 'Eren Yeager', 'lendario', 6, 5, 6),
  (40, 21, 'Luffy Monkey', 'lendario', 6, 5, 6),
  (40881, 16498, 'Mikasa Ackerman', 'epico', 4, 4, 18),
  (62, 21, 'Zoro Roronoa', 'epico', 4, 4, 18),
  (127212, 113415, 'Yuuji Itadori', 'epico', 4, 4, 18),
  (14, 20, 'Itachi Uchiha', 'epico', 4, 4, 18),
  (85, 20, 'Kakashi Hatake', 'epico', 4, 4, 18),
  (126071, 101922, 'Tanjirou Kamado', 'epico', 4, 4, 18),
  (17, 20, 'Naruto Uzumaki', 'epico', 4, 4, 18),
  (126635, 113415, 'Megumi Fushiguro', 'raro', 3, 3, 45),
  (127518, 101922, 'Nezuko Kamado', 'raro', 3, 3, 45),
  (129130, 101922, 'Inosuke Hashibira', 'raro', 3, 3, 45),
  (46494, 16498, 'Armin Arlert', 'raro', 3, 3, 45),
  (71121, 16498, 'Hange Zoe', 'raro', 3, 3, 45),
  (133704, 113415, 'Kento Nanami', 'raro', 3, 3, 45),
  (129131, 101922, 'Zenitsu Agatsuma', 'raro', 3, 3, 45),
  (61, 21, 'Robin Nico', 'raro', 3, 3, 45),
  (133700, 113415, 'Nobara Kugisaki', 'raro', 3, 3, 45),
  (305, 21, 'Sanji', 'comum', 2, 2, 100),
  (13, 20, 'Sasuke Uchiha', 'comum', 2, 2, 100),
  (130050, 101922, 'Giyuu Tomioka', 'comum', 2, 2, 100),
  (246, 813, 'Gokuu Son', 'comum', 2, 2, 100),
  (13767, 21, 'Law Trafalgar', 'comum', 2, 2, 100),
  (2007, 20, 'Shikamaru Nara', 'comum', 2, 2, 100),
  (913, 813, 'Vegeta', 'comum', 2, 2, 100),
  (2707, 813, 'Trunks', 'comum', 2, 2, 100),
  (2093, 813, 'Gohan Son', 'comum', 2, 2, 100),
  (914, 813, 'Piccolo', 'comum', 2, 2, 100)
on conflict (id) do update set anime_id = excluded.anime_id, name = excluded.name, rarity = excluded.rarity, cost = excluded.cost, torso_bonus = excluded.torso_bonus, weight = excluded.weight;

insert into game.part (ref, set_id, slot) values
  ('guardiao:cabeca', 'guardiao', 'cabeca'),
  ('guardiao:tronco', 'guardiao', 'tronco'),
  ('guardiao:bracoDireito', 'guardiao', 'bracoDireito'),
  ('guardiao:bracoEsquerdo', 'guardiao', 'bracoEsquerdo'),
  ('guardiao:pernas', 'guardiao', 'pernas'),
  ('perfurador:cabeca', 'perfurador', 'cabeca'),
  ('perfurador:tronco', 'perfurador', 'tronco'),
  ('perfurador:bracoDireito', 'perfurador', 'bracoDireito'),
  ('perfurador:bracoEsquerdo', 'perfurador', 'bracoEsquerdo'),
  ('perfurador:pernas', 'perfurador', 'pernas'),
  ('relampago:cabeca', 'relampago', 'cabeca'),
  ('relampago:tronco', 'relampago', 'tronco'),
  ('relampago:bracoDireito', 'relampago', 'bracoDireito'),
  ('relampago:bracoEsquerdo', 'relampago', 'bracoEsquerdo'),
  ('relampago:pernas', 'relampago', 'pernas'),
  ('farol:cabeca', 'farol', 'cabeca'),
  ('farol:tronco', 'farol', 'tronco'),
  ('farol:bracoDireito', 'farol', 'bracoDireito'),
  ('farol:bracoEsquerdo', 'farol', 'bracoEsquerdo'),
  ('farol:pernas', 'farol', 'pernas'),
  ('campanario:cabeca', 'campanario', 'cabeca'),
  ('campanario:tronco', 'campanario', 'tronco'),
  ('campanario:bracoDireito', 'campanario', 'bracoDireito'),
  ('campanario:bracoEsquerdo', 'campanario', 'bracoEsquerdo'),
  ('campanario:pernas', 'campanario', 'pernas'),
  ('espectro:cabeca', 'espectro', 'cabeca'),
  ('espectro:tronco', 'espectro', 'tronco'),
  ('espectro:bracoDireito', 'espectro', 'bracoDireito'),
  ('espectro:bracoEsquerdo', 'espectro', 'bracoEsquerdo'),
  ('espectro:pernas', 'espectro', 'pernas'),
  ('socorro:cabeca', 'socorro', 'cabeca'),
  ('socorro:tronco', 'socorro', 'tronco'),
  ('socorro:bracoDireito', 'socorro', 'bracoDireito'),
  ('socorro:bracoEsquerdo', 'socorro', 'bracoEsquerdo'),
  ('socorro:pernas', 'socorro', 'pernas'),
  ('curinga:cabeca', 'curinga', 'cabeca'),
  ('curinga:tronco', 'curinga', 'tronco'),
  ('curinga:bracoDireito', 'curinga', 'bracoDireito'),
  ('curinga:bracoEsquerdo', 'curinga', 'bracoEsquerdo'),
  ('curinga:pernas', 'curinga', 'pernas')
on conflict (ref) do update set set_id = excluded.set_id, slot = excluded.slot;

insert into game.income (kind, rarity, level, coins) values
  ('piloto', 'lendario', 1, 25),
  ('piloto', 'epico', 1, 12),
  ('piloto', 'raro', 1, 7),
  ('piloto', 'comum', 1, 4),
  ('peca', 'peca', 1, 3),
  ('piloto', 'lendario', 2, 56),
  ('piloto', 'epico', 2, 27),
  ('piloto', 'raro', 2, 16),
  ('piloto', 'comum', 2, 9),
  ('peca', 'peca', 2, 7),
  ('piloto', 'lendario', 3, 125),
  ('piloto', 'epico', 3, 60),
  ('piloto', 'raro', 3, 35),
  ('piloto', 'comum', 3, 20),
  ('peca', 'peca', 3, 15),
  ('piloto', 'lendario', 4, 275),
  ('piloto', 'epico', 4, 132),
  ('piloto', 'raro', 4, 77),
  ('piloto', 'comum', 4, 44),
  ('peca', 'peca', 4, 33),
  ('piloto', 'lendario', 5, 600),
  ('piloto', 'epico', 5, 288),
  ('piloto', 'raro', 5, 168),
  ('piloto', 'comum', 5, 96),
  ('peca', 'peca', 5, 72)
on conflict (kind, rarity, level) do update set coins = excluded.coins;

insert into game.universe_count (count, percent) values
  (2, 45),
  (3, 35),
  (4, 15),
  (5, 5)
on conflict (count) do update set percent = excluded.percent;

insert into game.auction_hours (hours) values
  (4),
  (12),
  (24)
on conflict (hours) do nothing;

insert into game.npc (stage, name, trophies, robot) values
  (1, 'Geladeira Valente', 820, '{"name":"Geladeira Valente","slots":{"cabeca":{"pilot":246,"pilotLevel":1,"part":"guardiao:cabeca","partLevel":1},"tronco":{"pilot":13767,"pilotLevel":1,"part":"curinga:tronco","partLevel":1},"bracoDireito":{"pilot":305,"pilotLevel":1,"part":"farol:bracoDireito","partLevel":1},"bracoEsquerdo":{"pilot":13,"pilotLevel":1,"part":"socorro:bracoEsquerdo","partLevel":1},"pernas":{"pilot":2707,"pilotLevel":1,"part":"perfurador:pernas","partLevel":1}}}'),
  (2, 'Tio do Guincho', 880, '{"name":"Tio do Guincho","slots":{"cabeca":{"pilot":913,"pilotLevel":1,"part":"farol:cabeca","partLevel":1},"tronco":{"pilot":2007,"pilotLevel":1,"part":"guardiao:tronco","partLevel":1},"bracoDireito":{"pilot":130050,"pilotLevel":1,"part":"perfurador:bracoDireito","partLevel":1},"bracoEsquerdo":{"pilot":13,"pilotLevel":1,"part":"guardiao:bracoEsquerdo","partLevel":1},"pernas":{"pilot":13767,"pilotLevel":1,"part":"relampago:pernas","partLevel":1}}}'),
  (3, 'Liquidificador do Caos', 940, '{"name":"Liquidificador do Caos","slots":{"cabeca":{"pilot":71121,"pilotLevel":1,"part":"curinga:cabeca","partLevel":1},"tronco":{"pilot":129130,"pilotLevel":1,"part":"curinga:tronco","partLevel":1},"bracoDireito":{"pilot":2707,"pilotLevel":1,"part":"curinga:bracoDireito","partLevel":1},"bracoEsquerdo":{"pilot":13767,"pilotLevel":1,"part":"perfurador:bracoEsquerdo","partLevel":1},"pernas":{"pilot":246,"pilotLevel":1,"part":"relampago:pernas","partLevel":1}}}'),
  (4, 'Senhor Boleto', 1000, '{"name":"Senhor Boleto","slots":{"cabeca":{"pilot":2007,"pilotLevel":1,"part":"espectro:cabeca","partLevel":1},"tronco":{"pilot":133704,"pilotLevel":1,"part":"espectro:tronco","partLevel":1},"bracoDireito":{"pilot":126635,"pilotLevel":1,"part":"espectro:bracoDireito","partLevel":1},"bracoEsquerdo":{"pilot":133700,"pilotLevel":1,"part":"espectro:bracoEsquerdo","partLevel":1},"pernas":{"pilot":305,"pilotLevel":1,"part":"espectro:pernas","partLevel":1}}}'),
  (5, 'Estagiário 3000', 1060, '{"name":"Estagiário 3000","slots":{"cabeca":{"pilot":85,"pilotLevel":2,"part":"relampago:cabeca","partLevel":2},"tronco":{"pilot":130050,"pilotLevel":2,"part":"relampago:tronco","partLevel":2},"bracoDireito":{"pilot":305,"pilotLevel":2,"part":"relampago:bracoDireito","partLevel":2},"bracoEsquerdo":{"pilot":13,"pilotLevel":2,"part":"relampago:bracoEsquerdo","partLevel":2},"pernas":{"pilot":129131,"pilotLevel":2,"part":"relampago:pernas","partLevel":2}}}'),
  (6, 'Dona Explosão', 1120, '{"name":"Dona Explosão","slots":{"cabeca":{"pilot":126071,"pilotLevel":2,"part":"campanario:cabeca","partLevel":2},"tronco":{"pilot":127212,"pilotLevel":2,"part":"campanario:tronco","partLevel":2},"bracoDireito":{"pilot":61,"pilotLevel":2,"part":"campanario:bracoDireito","partLevel":2},"bracoEsquerdo":{"pilot":126635,"pilotLevel":2,"part":"campanario:bracoEsquerdo","partLevel":2},"pernas":{"pilot":127518,"pilotLevel":2,"part":"campanario:pernas","partLevel":2}}}'),
  (7, 'Wi-Fi do Vizinho', 1190, '{"name":"Wi-Fi do Vizinho","slots":{"cabeca":{"pilot":85,"pilotLevel":2,"part":"farol:cabeca","partLevel":3},"tronco":{"pilot":14,"pilotLevel":2,"part":"farol:tronco","partLevel":3},"bracoDireito":{"pilot":246,"pilotLevel":2,"part":"farol:bracoDireito","partLevel":3},"bracoEsquerdo":{"pilot":17,"pilotLevel":2,"part":"farol:bracoEsquerdo","partLevel":3},"pernas":{"pilot":2007,"pilotLevel":2,"part":"farol:pernas","partLevel":3}}}'),
  (8, 'Lag Supremo', 1270, '{"name":"Lag Supremo","slots":{"cabeca":{"pilot":46494,"pilotLevel":2,"part":"guardiao:cabeca","partLevel":3},"tronco":{"pilot":133704,"pilotLevel":2,"part":"guardiao:tronco","partLevel":3},"bracoDireito":{"pilot":62,"pilotLevel":2,"part":"guardiao:bracoDireito","partLevel":3},"bracoEsquerdo":{"pilot":40882,"pilotLevel":2,"part":"guardiao:bracoEsquerdo","partLevel":3},"pernas":{"pilot":130050,"pilotLevel":2,"part":"guardiao:pernas","partLevel":3}}}'),
  (9, 'Despertador das Cinco', 1360, '{"name":"Despertador das Cinco","slots":{"cabeca":{"pilot":62,"pilotLevel":3,"part":"perfurador:cabeca","partLevel":3},"tronco":{"pilot":40881,"pilotLevel":3,"part":"perfurador:tronco","partLevel":3},"bracoDireito":{"pilot":127212,"pilotLevel":3,"part":"perfurador:bracoDireito","partLevel":3},"bracoEsquerdo":{"pilot":126635,"pilotLevel":3,"part":"perfurador:bracoEsquerdo","partLevel":3},"pernas":{"pilot":45627,"pilotLevel":3,"part":"perfurador:pernas","partLevel":3}}}'),
  (10, 'Segunda-Feira', 1460, '{"name":"Segunda-Feira","slots":{"cabeca":{"pilot":127691,"pilotLevel":3,"part":"curinga:cabeca","partLevel":4},"tronco":{"pilot":40882,"pilotLevel":3,"part":"curinga:tronco","partLevel":4},"bracoDireito":{"pilot":62,"pilotLevel":3,"part":"curinga:bracoDireito","partLevel":4},"bracoEsquerdo":{"pilot":129130,"pilotLevel":3,"part":"curinga:bracoEsquerdo","partLevel":4},"pernas":{"pilot":45627,"pilotLevel":3,"part":"curinga:pernas","partLevel":4}}}')
on conflict (stage) do update set name = excluded.name, trophies = excluded.trophies, robot = excluded.robot;

commit;

