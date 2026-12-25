/* AI-Central selection UX refresh */
(() => {
  const capabilityCopy = {
    moderation: ["Moderasyon", "Sunucu kurallarına aykırı içerikleri işaretler ve yöneticilere öneri sunar."],
    announcements: ["Duyurular", "Yönetici tarafından hazırlanan duyuruları ilgili kanallarda paylaşmaya yardımcı olur."],
    spam_detection: ["Spam koruması", "Tekrarlanan ve şüpheli mesajları tespit edip incelemeye sunar."],
    profanity_filter: ["Kural filtresi", "Belirlediğin kelime ve ifade kurallarına uyan içerikleri işaretler."],
    faq: ["Sık sorulan sorular", "Sunucu hakkında tanımladığın bilgilere göre soruları yanıtlar."],
    welcome_messages: ["Karşılama", "Yeni katılan üyeler için sunucuya özel karşılama mesajları hazırlar."]
  };
  function enhanceCapabilities() {
    document.querySelectorAll('.aicBotCapability').forEach(input => {
      const label = input.closest('label');
      if (!label || label.dataset.enhanced) return;
      const [title, description] = capabilityCopy[input.value] || [input.value, 'Bu yeteneği bot için etkinleştir.'];
      label.dataset.enhanced = 'true';
      label.classList.add('aic-capability-card');
      const copy = document.createElement('span');
      copy.className = 'aic-capability-copy';
      const strong = document.createElement('strong');
      strong.textContent = title;
      const small = document.createElement('small');
      small.textContent = description;
      copy.append(strong, small);
      label.append(copy);
      input.setAttribute('aria-label', title);
    });
    const row = document.querySelector('#aicBotBlueprintPanel .row');
    if (row && !row.dataset.selectionHint) {
      row.dataset.selectionHint = 'true';
      row.classList.add('aic-capability-grid');
      const hint = document.createElement('p');
      hint.className = 'aic-selection-hint';
      hint.textContent = 'Botun kullanmasını istediğin yetenekleri seç. Birden fazla yeteneği aynı anda etkinleştirebilirsin.';
      row.before(hint);
    }
  }
  function enhanceServerPicker() {
    const select = document.getElementById('aicBotServer');
    if (!select || select.dataset.customPicker === 'true') return;
    select.dataset.customPicker = 'true';
    const wrapper = document.createElement('div');
    wrapper.className = 'aic-server-picker';
    const trigger = document.createElement('button');
    trigger.type = 'button';
    trigger.className = 'aic-server-picker-trigger';
    trigger.setAttribute('aria-haspopup', 'listbox');
    trigger.setAttribute('aria-expanded', 'false');
    const triggerText = document.createElement('span');
    triggerText.className = 'aic-server-picker-copy';
    const title = document.createElement('strong');
    const subtitle = document.createElement('small');
    triggerText.append(title, subtitle);
    const chevron = document.createElement('span');
    chevron.className = 'aic-picker-chevron';
    chevron.textContent = '⌄';
    trigger.append(triggerText, chevron);
    const list = document.createElement('div');
    list.className = 'aic-server-picker-list';
    list.setAttribute('role', 'listbox');
    list.hidden = true;
    select.parentNode.insertBefore(wrapper, select);
    wrapper.append(trigger, list);
    wrapper.append(select);
    select.classList.add('aic-native-select-sync');
    function render() {
      const options = [...select.options].filter(o => o.value);
      const chosen = select.selectedOptions[0];
      title.textContent = chosen?.textContent || 'Bir sunucu seç';
      subtitle.textContent = chosen ? 'Bot bu sunucu için taslak olarak oluşturulacak.' : 'Bot taslağının hangi sunucuya ait olacağını belirle.';
      list.replaceChildren();
      if (!options.length) {
        const empty = document.createElement('div');
        empty.className = 'aic-server-empty';
        empty.textContent = 'Henüz seçilebilir sunucu yok. Önce Sunucular bölümünden bir sunucu oluştur veya katıl.';
        list.append(empty);
      }
      options.forEach(option => {
        const item = document.createElement('button');
        item.type = 'button';
        item.className = 'aic-server-option' + (option.value === select.value ? ' selected' : '');
        item.setAttribute('role', 'option');
        item.setAttribute('aria-selected', option.value === select.value ? 'true' : 'false');
        const mark = document.createElement('span');
        mark.className = 'aic-server-option-mark';
        mark.textContent = option.value === select.value ? '✓' : '▦';
        const text = document.createElement('span');
        text.className = 'aic-server-option-copy';
        const name = document.createElement('strong');
        name.textContent = option.textContent;
        const desc = document.createElement('small');
        desc.textContent = 'Bu sunucuya bağlı bot taslağı';
        text.append(name, desc);
        item.append(mark, text);
        item.addEventListener('click', () => {
          select.value = option.value;
          select.dispatchEvent(new Event('change', {bubbles:true}));
          close();
          render();
        });
        list.append(item);
      });
    }
    function close() { list.hidden = true; trigger.setAttribute('aria-expanded', 'false'); }
    trigger.addEventListener('click', () => {
      const open = list.hidden;
      list.hidden = !open;
      trigger.setAttribute('aria-expanded', String(open));
    });
    select.addEventListener('change', render);
    new MutationObserver(render).observe(select, {childList:true,subtree:true,attributes:true});
    document.addEventListener('click', event => { if (!wrapper.contains(event.target)) close(); });
    render();
  }
  function run() { enhanceCapabilities(); enhanceServerPicker(); }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', run);
  else run();
  new MutationObserver(run).observe(document.documentElement, {childList:true,subtree:true});
})();