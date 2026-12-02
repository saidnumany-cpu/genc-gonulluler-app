import { useState } from 'react';
import { KeyboardAvoidingView, Linking, Platform, Pressable, ScrollView, Share, View } from 'react-native';
import { router, useLocalSearchParams } from 'expo-router';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth-context';
import { useAppData } from '@/lib/app-data';
import { claimTask, closeTask, submitTask, unclaimTask } from '@/lib/data';
import { calendarUrl, dateParts, deadlineLabel, daysLeft, formatDuration, isExpired, openMap, relativeDay, taskTime } from '@/lib/dates';
import { formatNumber } from '@/lib/impact';
import { orgByName, orgSlug } from '@/lib/orgs';
import { categoryLabel } from '@/lib/types';
import { Glass, useLiquidGlass } from '@/components/Glass';
import { Icon } from '@/components/Icon';
import { Button, Card, Empty, Field, IconButton, OrgLogo, Pill, T } from '@/components/ui';
import { useLayout } from '@/lib/use-layout';
import { radius, useColors } from '@/theme';

const isUrl = (s: string) => /^https?:\/\/\S+\.\S+/.test(s.trim());

export default function GorevDetay() {
  const colors = useColors();
  const { id } = useLocalSearchParams<{ id: string }>();
  const insets = useSafeAreaInsets();
  const { isDesktop } = useLayout();
  const glass = useLiquidGlass();
  const contentWidth = isDesktop ? 760 : 560;
  const { profile } = useAuth();
  const { tasks, claimByTask, isMatch, isSaved, toggleSave } = useAppData();
  const task = tasks.find((t) => t.id === id);
  const claim = id ? claimByTask[id] : undefined;
  const [link, setLink] = useState('');
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const [confirmLeave, setConfirmLeave] = useState(false);
  const [justClaimed, setJustClaimed] = useState(false);

  const back = () => (router.canGoBack() ? router.back() : router.replace('/gorevler'));

  if (!task || !profile) {
    return (
      <View style={{ flex: 1, padding: 20, paddingTop: insets.top + 20, gap: 16, backgroundColor: colors.bg }}>
        <Empty icon="search" title="Görev bulunamadı" text="Bu görev kaldırılmış ya da yayından alınmış olabilir." />
        <Button label="Görevlere dön" variant="outline" onPress={back} />
      </View>
    );
  }

  async function run(fn: () => Promise<void>) {
    setBusy(true);
    setError('');
    try {
      await fn();
    } catch {
      setError('İşlem tamamlanamadı. Bağlantını kontrol edip tekrar dene.');
    } finally {
      setBusy(false);
    }
  }

  async function share() {
    try {
      await Share.share({
        message: `${task!.org} gönüllü arıyor: “${task!.title}”. ${task!.impactText}. Genç Gönüllüler uygulamasında bu göreve katılabilirsin.`,
      });
    } catch {}
  }

  const status = claim?.status;
  const isOwner = !!task.createdBy && task.createdBy === profile.uid;
  const onSite = task.mode === 'yerinde';
  const time = taskTime(task);
  const dl = deadlineLabel(task);
  const left = daysLeft(task);
  const expired = isExpired(task);
  const saved = isSaved(task.id);
  const org = orgByName(task.org);
  const canSubmit = onSite ? link.trim().length >= 3 : isUrl(link);
  const fixRequested = (status === 'claimed' || status === 'rejected') && !!claim?.submittedAt;

  const facts: [string, string][] = [
    ['Süre', formatDuration(task.minutes)],
    ['Yer', onSite ? task.city : 'Uzaktan'],
    ['Ulaşacak', `${formatNumber(task.impactCount)} kişi`],
  ];
  if (task.capacity) facts.push(['Aranan', `${task.capacity} gönüllü`]);

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: glass ? insets.bottom + 110 : 24 }} keyboardShouldPersistTaps="handled">
        <View
          style={{
            backgroundColor: colors.red,
            paddingTop: insets.top + (isDesktop ? 28 : 12),
            paddingHorizontal: isDesktop ? 40 : 20,
            paddingBottom: isDesktop ? 40 : 28,
            borderBottomLeftRadius: 32,
            borderBottomRightRadius: 32,
            gap: 14,
            overflow: 'hidden',
          }}
        >
          <View style={{ position: 'absolute', right: -90, bottom: -110, width: 260, height: 260, borderRadius: 130, borderWidth: 2, borderColor: 'rgba(255,255,255,0.2)' }} />
          <View style={{ gap: 14, width: '100%', maxWidth: contentWidth, alignSelf: 'center' }}>
            <View style={{ flexDirection: 'row', justifyContent: 'space-between' }}>
              <IconButton icon="back" label="Geri" tone="glass" onPress={back} />
              <View style={{ flexDirection: 'row', gap: 10 }}>
                <IconButton icon="share" label="Paylaş" tone="glass" onPress={share} />
                <IconButton icon="bookmark" label={saved ? 'Kaydedilenlerden çıkar' : 'Kaydet'} tone="glass" filled={saved} onPress={() => toggleSave(task.id)} />
              </View>
            </View>
            <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
              <Pill label={categoryLabel(task.category)} tone="white" />
              {task.createdBy ? <Pill label="Gönüllü açtı" tone="glass" /> : null}
              {isMatch(task) ? <Pill label="Yeteneğine uygun" tone="glass" icon="sparkle" /> : null}
              {dl ? <Pill label={dl.text} tone={dl.urgent ? 'white' : 'glass'} icon="clock" /> : null}
            </View>
            <T w="extrabold" size={isDesktop ? 32 : 25} color={colors.white} style={{ letterSpacing: -0.7, lineHeight: isDesktop ? 38 : 31 }} accessibilityRole="header">
              {task.title}
            </T>
            <Pressable
              accessibilityRole="link"
              accessibilityLabel={`${task.org} kurum sayfası`}
              onPress={() => router.push({ pathname: '/kurum/[slug]', params: { slug: org?.slug ?? orgSlug(task.org) } })}
              style={({ pressed }) => ({ flexDirection: 'row', gap: 10, alignItems: 'center', opacity: pressed ? 0.8 : 1 })}
            >
              <OrgLogo name={task.org} size={38} onDark />
              <View style={{ flex: 1 }}>
                <T w="bold" size={14} color={colors.white}>
                  {task.org}
                </T>
                <T size={12} color={colors.white} style={{ opacity: 0.9 }}>
                  {task.city} · {task.cause}
                  {task.createdByName && task.createdByName !== task.org ? ` · Açan: ${task.createdByName}` : ''}
                </T>
              </View>
              <Icon name="chevron" size={18} color={colors.white} strokeWidth={2.2} />
            </Pressable>
          </View>
        </View>

        <View style={{ padding: 20, paddingTop: isDesktop ? 28 : 20, gap: 16, width: '100%', maxWidth: contentWidth + 40, alignSelf: 'center' }}>
          {justClaimed && status === 'claimed' ? (
            <Card style={{ backgroundColor: colors.successSoft, borderColor: colors.successSoft, flexDirection: 'row', alignItems: 'center' }}>
              <Icon name="check" size={22} color={colors.success} strokeWidth={2.6} />
              <T w="bold" size={14} color={colors.success} style={{ flex: 1, lineHeight: 20 }}>
                Görevi üstlendin! {onSite ? 'Takvimine eklemeyi unutma.' : 'Bitirince bağlantını aşağıdan teslim et.'}
              </T>
            </Card>
          ) : null}

          <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
            {facts.map(([label, value]) => (
              <View
                key={label}
                style={{ flexGrow: 1, flexBasis: facts.length === 4 ? '40%' : '28%', minWidth: 96, backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 12, gap: 2 }}
              >
                <T w="semibold" size={11} color={colors.muted}>
                  {label}
                </T>
                <T w="extrabold" size={15}>
                  {value}
                </T>
              </View>
            ))}
          </View>

          {expired && !status ? (
            <Card style={{ backgroundColor: colors.warnSoft, borderColor: colors.warnSoft }}>
              <T w="bold" size={14} color={colors.warn} style={{ lineHeight: 20 }}>
                Bu görevin başvuru süresi doldu. Benzer görevler için Görevler sekmesine göz atabilirsin.
              </T>
            </Card>
          ) : null}

          {onSite && (task.place || time) ? (
            <Card style={{ gap: 14 }}>
              <View style={{ flexDirection: 'row', gap: 14, alignItems: 'center' }}>
                {time ? (
                  <View style={{ width: 58, borderRadius: 16, borderWidth: 1, borderColor: colors.border, overflow: 'hidden', alignItems: 'center' }}>
                    <View style={{ backgroundColor: colors.red, alignSelf: 'stretch', paddingVertical: 3 }}>
                      <T w="extrabold" size={11} color={colors.white} style={{ textAlign: 'center', letterSpacing: 0.6 }}>
                        {time.recurring ? 'HER' : dateParts(time.start).month}
                      </T>
                    </View>
                    <T w="extrabold" size={time.recurring ? 12 : 22} style={{ paddingVertical: time.recurring ? 10 : 6 }}>
                      {time.recurring ? dateParts(time.start).short : dateParts(time.start).day}
                    </T>
                  </View>
                ) : null}
                <View style={{ flex: 1, gap: 4 }}>
                  <T w="extrabold" size={15}>
                    {time
                      ? time.recurring
                        ? `Her ${dateParts(time.start).weekday} · sıradaki ${relativeDay(time.start)}`
                        : `${relativeDay(time.start)}, ${dateParts(time.start).weekday}`
                      : task.when}
                  </T>
                  <T size={13} color={colors.muted}>
                    {time ? `${dateParts(time.start).time} – ${dateParts(time.end).time}` : ''}
                  </T>
                  {task.place ? (
                    <View style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                      <Icon name="pin" size={14} color={colors.red} strokeWidth={2.2} />
                      <T w="semibold" size={13} color={colors.text} style={{ flex: 1 }}>
                        {task.place}, {task.city}
                      </T>
                    </View>
                  ) : null}
                </View>
              </View>
              {status !== 'approved' ? <View style={{ flexDirection: 'row', gap: 8 }}>
                {time ? (
                  <Button
                    label="Takvime ekle"
                    icon="calendar"
                    iconLeft
                    variant="outline"
                    size="md"
                    onPress={() => Linking.openURL(calendarUrl(task, time))}
                    style={{ flex: 1 }}
                  />
                ) : null}
                {task.place ? <Button label="Haritada aç" icon="map" iconLeft variant="outline" size="md" onPress={() => openMap(task)} style={{ flex: 1 }} /> : null}
              </View> : null}
            </Card>
          ) : null}

          <Card dark>
            <T w="bold" size={12} color={colors.redOnDark} style={{ letterSpacing: 0.8 }}>
              YARATACAĞIN ETKİ
            </T>
            <T w="bold" size={17} color={colors.onInverse} style={{ lineHeight: 24 }}>
              {task.impactText}.
            </T>
          </Card>

          <View style={{ gap: 10 }}>
            <T w="extrabold" size={16} accessibilityRole="header">
              Ne yapacaksın?
            </T>
            {task.steps.map((s, i) => (
              <View
                key={i}
                style={{ flexDirection: 'row', gap: 12, alignItems: 'flex-start', backgroundColor: colors.card, borderWidth: 1, borderColor: colors.border, borderRadius: radius.md, padding: 14 }}
              >
                <View style={{ width: 26, height: 26, borderRadius: 13, backgroundColor: colors.redSoft, alignItems: 'center', justifyContent: 'center' }}>
                  <T w="extrabold" size={13} color={colors.redDark}>
                    {i + 1}
                  </T>
                </View>
                <T size={14} color={colors.text} style={{ flex: 1, lineHeight: 20 }}>
                  {s}
                </T>
              </View>
            ))}
          </View>

          {org ? (
            <Pressable
              accessibilityRole="link"
              onPress={() => router.push({ pathname: '/kurum/[slug]', params: { slug: org.slug } })}
              style={({ pressed }) => ({
                flexDirection: 'row',
                gap: 12,
                alignItems: 'center',
                backgroundColor: colors.card,
                borderWidth: 1,
                borderColor: colors.border,
                borderRadius: radius.lg,
                padding: 16,
                opacity: pressed ? 0.85 : 1,
              })}
            >
              <OrgLogo name={org.name} size={46} />
              <View style={{ flex: 1, gap: 3 }}>
                <T w="bold" size={12} color={colors.muted}>
                  KURUM HAKKINDA
                </T>
                <T size={13} color={colors.text} style={{ lineHeight: 19 }} numberOfLines={3}>
                  {org.about}
                </T>
              </View>
              <Icon name="chevron" size={18} color={colors.faint} strokeWidth={2.2} />
            </Pressable>
          ) : null}

          {isOwner ? (
            <Card>
              <T w="extrabold" size={16}>
                Bu görevi sen açtın
              </T>
              <T size={13} color={colors.muted} style={{ lineHeight: 19 }}>
                Diğer gönüllüler bu görevi üstlenebilir. Yeterli destek bulduysan yayından kaldırabilirsin.
              </T>
              <Button label="Yayından kaldır" variant="outline" loading={busy} onPress={() => run(() => closeTask(task.id))} />
            </Card>
          ) : null}

          {status === 'claimed' || status === 'rejected' ? (
            <Card style={fixRequested ? { borderColor: colors.warn } : undefined}>
              {fixRequested ? <Pill label="Kurum düzeltme istedi" tone="warn" icon="pen" /> : null}
              <T w="extrabold" size={16}>
                {onSite ? 'Katılımını bildir' : 'Teslim et'}
              </T>
              <T size={13} color={colors.muted} style={{ lineHeight: 19 }}>
                {onSite
                  ? 'Göreve katıldıktan sonra kısa bir not yaz (örn. "3 saat dağıtımdaydım, 40 koli hazırladık"). Kurum katılımını onaylayınca etkin profiline işlenir.'
                  : 'Çalışmanı Google Drive, Figma, GitHub ya da benzeri bir yere yükleyip paylaşım bağlantısını buraya yapıştır. Kurum onaylayınca etkin profiline işlenir.'}
              </T>
              {left !== null && left >= 0 && left <= 3 ? (
                <T w="bold" size={13} color={colors.warn}>
                  {left === 0 ? 'Bugün son gün.' : `Teslim için ${left} gün kaldı.`}
                </T>
              ) : null}
              {onSite ? (
                <Field label="Katılım notu" value={link} onChangeText={setLink} placeholder="Ne yaptın?" multiline maxLength={400} style={{ minHeight: 80, textAlignVertical: 'top' }} />
              ) : (
                <Field
                  label="Bağlantı"
                  value={link}
                  onChangeText={setLink}
                  placeholder="https://"
                  autoCapitalize="none"
                  keyboardType="url"
                  hint={link && !isUrl(link) ? 'Bağlantı https:// ile başlamalı.' : undefined}
                />
              )}
              <Button
                label={onSite ? 'Katıldım' : 'Teslim et'}
                icon="check"
                disabled={!canSubmit}
                loading={busy}
                onPress={() => run(() => submitTask(profile.uid, task.id, link.trim()))}
              />
            </Card>
          ) : null}

          {status === 'submitted' ? (
            <Card>
              <View style={{ flexDirection: 'row', gap: 10, alignItems: 'center' }}>
                <Icon name="clock" size={20} color={colors.red} strokeWidth={2} />
                <T w="extrabold" size={16}>
                  Kurum onayı bekleniyor
                </T>
              </View>
              <T size={13} color={colors.muted} style={{ lineHeight: 19 }}>
                Teslimin {task.org} ekibine iletildi. Onaylandığında etki hikâyen “Etkim” sekmesinde görünecek.
              </T>
              {claim?.link ? (
                isUrl(claim.link) ? (
                  <Pressable onPress={() => Linking.openURL(claim.link!)} accessibilityRole="link" style={{ flexDirection: 'row', gap: 6, alignItems: 'center' }}>
                    <Icon name="link" size={15} color={colors.red} strokeWidth={2} />
                    <T w="bold" size={13} color={colors.redDark} numberOfLines={1} style={{ flex: 1 }}>
                      {claim.link}
                    </T>
                  </Pressable>
                ) : (
                  <T size={13} color={colors.text} style={{ lineHeight: 19 }}>
                    Notun: {claim.link}
                  </T>
                )
              ) : null}
            </Card>
          ) : null}

          {status === 'approved' ? (
            <Card style={{ backgroundColor: colors.redSoft, borderColor: colors.redSoft }}>
              <T w="extrabold" size={16} color={colors.redDark}>
                Tamamlandı · {formatNumber(claim?.impact ?? 0)} kişiye ulaştı
              </T>
              {claim?.story ? (
                <T size={14} color={colors.onSoft} style={{ lineHeight: 20 }}>
                  “{claim.story}”
                </T>
              ) : null}
              <Button label="Etkimi paylaş" icon="share" variant="primary" size="md" onPress={() => router.push('/paylas')} />
            </Card>
          ) : null}

          {error ? (
            <T w="semibold" size={13} color={colors.redDark} accessibilityLiveRegion="polite">
              {error}
            </T>
          ) : null}
        </View>
      </ScrollView>

      {!isOwner && ((!status && !expired) || status === 'claimed') ? (
        <Glass
          fallbackColor={colors.card}
          style={
            glass
              ? { position: 'absolute', left: 14, right: 14, bottom: insets.bottom + 6, padding: 8, borderRadius: 36 }
              : { paddingHorizontal: 20, paddingTop: 12, paddingBottom: insets.bottom + 14, borderTopWidth: 1, borderTopColor: colors.border }
          }
        >
          <View style={{ width: '100%', maxWidth: contentWidth, alignSelf: 'center', alignItems: isDesktop ? 'flex-end' : 'stretch' }}>
            {!status ? (
              <Button
                label="Görevi üstlen"
                icon="arrow"
                loading={busy}
                onPress={() =>
                  run(async () => {
                    await claimTask(profile, task);
                    setJustClaimed(true);
                  })
                }
                style={isDesktop ? { minWidth: 260 } : undefined}
              />
            ) : confirmLeave ? (
              <View style={{ flexDirection: 'row', gap: 8 }}>
                <Button label="Vazgeç" variant="ghost" onPress={() => setConfirmLeave(false)} style={{ flex: 1 }} />
                <Button
                  label="Evet, bırak"
                  variant="dark"
                  loading={busy}
                  onPress={() =>
                    run(async () => {
                      await unclaimTask(profile.uid, task.id);
                      setConfirmLeave(false);
                      setJustClaimed(false);
                    })
                  }
                  style={{ flex: 1 }}
                />
              </View>
            ) : (
              <Button label="Görevi bırak" variant="outline" onPress={() => setConfirmLeave(true)} style={isDesktop ? { minWidth: 260 } : undefined} />
            )}
          </View>
        </Glass>
      ) : null}
    </KeyboardAvoidingView>
  );
}
