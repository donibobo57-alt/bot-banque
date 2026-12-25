const express = require('express');
const { PermissionFlagsBits, ChannelType } = require('discord.js');

module.exports = function attachFabutaApi(client) {
  const app = express();
  const port = Number(process.env.FABUTA_PORT || 8787);
  const apiKey = (process.env.FABUTA_API_KEY || '').trim();

  if (!apiKey) {
    console.warn('[Fabuta] FABUTA_API_KEY absent : panneau désactivé.');
    return;
  }

  app.disable('x-powered-by');
  app.use((req, res, next) => {
    res.setHeader('Access-Control-Allow-Origin', '*');
    res.setHeader('Access-Control-Allow-Headers', 'Authorization, Content-Type');
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
    if (req.method === 'OPTIONS') return res.sendStatus(204);
    next();
  });
  app.use(express.json({ limit: '32kb' }));

  let windowStart = Date.now();
  let requestCount = 0;
  app.use((req, res, next) => {
    if (Date.now() - windowStart > 60_000) {
      windowStart = Date.now();
      requestCount = 0;
    }
    requestCount += 1;
    if (requestCount > 120) return res.status(429).json({ error: 'Trop de requêtes. Réessaie dans une minute.' });
    const supplied = (req.get('authorization') || '').replace(/^Bearer\s+/i, '');
    if (supplied.length !== apiKey.length || !require('crypto').timingSafeEqual(Buffer.from(supplied), Buffer.from(apiKey))) {
      return res.status(401).json({ error: 'Clé Fabuta invalide.' });
    }
    next();
  });

  const fail = (res, error, status = 400) => res.status(status).json({ error });
  const getGuild = (id) => client.guilds.cache.get(String(id));
  const getMember = async (guild, id) => guild.members.fetch(String(id));
  const canModerate = (member, target, permission) =>
    member.permissions.has(permission) &&
    target.id !== member.id &&
    target.id !== guildOwnerId(target.guild) &&
    target.roles.highest.comparePositionTo(member.roles.highest) < 0;

  function guildOwnerId(guild) { return guild.ownerId; }

  app.get('/api/health', (_req, res) => res.json({ ok: true, bot: client.user?.tag || null }));
  app.get('/api/guilds', (_req, res) => {
    res.json(client.guilds.cache.map(g => ({ id: g.id, name: g.name, icon: g.iconURL({ size: 64 }) })));
  });
  app.get('/api/guilds/:guildId/channels', async (req, res) => {
    const guild = getGuild(req.params.guildId);
    if (!guild) return fail(res, 'Serveur introuvable.', 404);
    const channels = await guild.channels.fetch();
    res.json(channels.filter(c => c && [ChannelType.GuildText, ChannelType.GuildAnnouncement, ChannelType.GuildVoice, ChannelType.GuildStageVoice].includes(c.type))
      .map(c => ({ id: c.id, name: c.name, type: c.type })));
  });
  app.get('/api/guilds/:guildId/members', async (req, res) => {
    const guild = getGuild(req.params.guildId);
    if (!guild) return fail(res, 'Serveur introuvable.', 404);
    const query = String(req.query.q || '').slice(0, 60).toLowerCase();
    const members = await guild.members.fetch({ limit: 100 }).catch(() => null);
    if (!members) return fail(res, 'Impossible de charger les membres. Vérifie Server Members Intent.', 403);
    res.json(members.filter(m => !m.user.bot && (!query || m.user.username.toLowerCase().includes(query) || m.displayName.toLowerCase().includes(query) || m.id.includes(query)))
      .first(50).map(m => ({ id: m.id, username: m.user.username, displayName: m.displayName, avatar: m.displayAvatarURL({ size: 64 }), voiceChannelId: m.voice.channelId })));
  });

  app.post('/api/actions/voice-mute', async (req, res) => {
    const { guildId, memberId, muted } = req.body || {};
    if (typeof muted !== 'boolean') return fail(res, 'Le champ muted doit être vrai ou faux.');
    const guild = getGuild(guildId);
    if (!guild) return fail(res, 'Serveur introuvable.', 404);
    const target = await getMember(guild, memberId).catch(() => null);
    if (!target || !target.voice.channel) return fail(res, 'Membre introuvable ou absent du vocal.', 404);
    const me = await guild.members.fetchMe();
    if (!me.permissions.has(PermissionFlagsBits.MuteMembers) || target.roles.highest.comparePositionTo(me.roles.highest) >= 0) return fail(res, 'Permissions ou hiérarchie insuffisantes.', 403);
    await target.voice.setMute(muted, 'Action manuelle depuis Fabuta Control');
    res.json({ ok: true });
  });

  app.post('/api/actions/timeout', async (req, res) => {
    const { guildId, memberId, minutes, reason } = req.body || {};
    const duration = Number(minutes);
    if (!Number.isInteger(duration) || duration < 1 || duration > 60) return fail(res, 'Durée autorisée : 1 à 60 minutes.');
    const guild = getGuild(guildId);
    if (!guild) return fail(res, 'Serveur introuvable.', 404);
    const target = await getMember(guild, memberId).catch(() => null);
    if (!target) return fail(res, 'Membre introuvable.', 404);
    const me = await guild.members.fetchMe();
    if (!me.permissions.has(PermissionFlagsBits.ModerateMembers) || target.roles.highest.comparePositionTo(me.roles.highest) >= 0 || target.id === guild.ownerId) return fail(res, 'Permissions ou hiérarchie insuffisantes.', 403);
    await target.timeout(duration * 60_000, String(reason || 'Action manuelle Fabuta').slice(0, 300));
    res.json({ ok: true });
  });

  app.post('/api/actions/move', async (req, res) => {
    const { guildId, memberId, channelId } = req.body || {};
    const guild = getGuild(guildId);
    if (!guild) return fail(res, 'Serveur introuvable.', 404);
    const target = await getMember(guild, memberId).catch(() => null);
    const channel = guild.channels.cache.get(String(channelId));
    if (!target || !target.voice.channel || !channel || ![ChannelType.GuildVoice, ChannelType.GuildStageVoice].includes(channel.type)) return fail(res, 'Membre ou salon vocal invalide.');
    const me = await guild.members.fetchMe();
    if (!me.permissions.has(PermissionFlagsBits.MoveMembers) || target.roles.highest.comparePositionTo(me.roles.highest) >= 0 || target.id === guild.ownerId) return fail(res, 'Permissions ou hiérarchie insuffisantes.', 403);
    await target.voice.setChannel(channel, 'Déplacement ponctuel demandé depuis Fabuta Control');
    res.json({ ok: true });
  });

  app.post('/api/actions/say', async (req, res) => {
    const { guildId, channelId, message } = req.body || {};
    const guild = getGuild(guildId);
    if (!guild) return fail(res, 'Serveur introuvable.', 404);
    const channel = guild.channels.cache.get(String(channelId));
    const text = String(message || '').trim();
    if (!channel || !channel.isTextBased() || !text || text.length > 1500) return fail(res, 'Salon ou message invalide (1 500 caractères maximum).');
    const me = await guild.members.fetchMe();
    if (!channel.permissionsFor(me)?.has(PermissionFlagsBits.SendMessages)) return fail(res, 'Le bot ne peut pas écrire dans ce salon.', 403);
    await channel.send({ content: text, allowedMentions: { parse: [] } });
    res.json({ ok: true });
  });

  app.post('/api/actions/delete-message', async (req, res) => {
    const { guildId, channelId, messageId } = req.body || {};
    const guild = getGuild(guildId);
    if (!guild) return fail(res, 'Serveur introuvable.', 404);
    const channel = guild.channels.cache.get(String(channelId));
    if (!channel || !channel.isTextBased() || !channel.messages) return fail(res, 'Salon textuel invalide.');
    const me = await guild.members.fetchMe();
    if (!channel.permissionsFor(me)?.has(PermissionFlagsBits.ManageMessages)) return fail(res, 'Le bot ne peut pas gérer les messages dans ce salon.', 403);
    const message = await channel.messages.fetch(String(messageId)).catch(() => null);
    if (!message) return fail(res, 'Message introuvable.', 404);
    await message.delete();
    res.json({ ok: true });
  });

  app.listen(port, '0.0.0.0', () => console.log('[Fabuta] API prête sur le port ' + port));
};
