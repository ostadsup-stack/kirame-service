(function () {
  const API_BASE = '';

  function getSelectedServices(form, name) {
    const checkboxes = form.querySelectorAll(`input[name="${name}"]:checked`);
    return Array.from(checkboxes).map(function (el) { return el.value; });
  }

  function showStatus(el, message, isError) {
    if (!el) return;
    el.className = 'form-status-wrap' + (isError ? ' form-status-error' : ' form-status-loading');
    el.textContent = message;
  }

  function showSuccessBox(el, nom, isDevis) {
    if (!el) return;
    var titre = 'Merci ' + (nom || 'Monsieur/Madame') + ',';
    var texte = 'Nous avons bien reçu votre ' + (isDevis ? 'demande de devis' : 'message') + '. Nous vous contacterons dans les plus brefs délais.';
    el.className = 'form-status-wrap';
    el.innerHTML = '<div class="form-success-box">' +
      '<span class="form-success-icon" aria-hidden="true">✓</span>' +
      '<div class="form-success-title">' + titre + '</div>' +
      '<div class="form-success-text">' + texte + '</div>' +
      '</div>';
  }

  document.getElementById('form-contact').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target;
    var statusEl = document.getElementById('contact-status');
    var services = getSelectedServices(form, 'services');
    if (services.length === 0) {
      showStatus(statusEl, 'Veuillez sélectionner au moins un service.', true);
      return;
    }
    var data = {
      nom: form.nom.value.trim(),
      email: form.email.value.trim(),
      telephone: form.telephone.value.trim(),
      ville: form.ville.value.trim(),
      services: services,
      message: form.message.value.trim()
    };
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    showStatus(statusEl, 'Envoi en cours…', false);
    statusEl.className = 'form-status-wrap form-status-loading';
    (async function submitContact() {
      var skipSupabase = false;
      try {
        try {
          var cfgRes = await fetch(API_BASE + '/api/supabase/public-config');
          if (cfgRes.ok) {
            var cfg = await cfgRes.json();
            if (cfg && cfg.ok && cfg.url && cfg.anonKey) {
              try {
                var mod = await import('https://esm.sh/@supabase/supabase-js@2.95.3');
                var servicesStr = services.join(', ');
                var sb = mod.createClient(cfg.url, cfg.anonKey);
                var ins = await sb.from('contact').insert({
                  nom: data.nom,
                  email: data.email,
                  telephone: data.telephone,
                  ville: data.ville,
                  services: servicesStr,
                  message: data.message
                });
                if (ins && !ins.error) skipSupabase = true;
              } catch (ignore) {
                /* CDN / réseau : envoi serveur assure Sheet + email (+ Supabase si service_role) */
              }
            }
          }
        } catch (ignore) {}

        var payload = {
          nom: data.nom,
          email: data.email,
          telephone: data.telephone,
          ville: data.ville,
          services: data.services,
          message: data.message
        };
        if (skipSupabase) payload.skipSupabase = true;

        var res = await fetch(API_BASE + '/api/contact', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify(payload)
        });
        var text = await res.text();
        var json;
        try {
          json = JSON.parse(text);
        } catch (ignore) {
          throw new Error('Réponse serveur invalide. Utilisez l’URL du serveur (ex. http://localhost:3000), pas un fichier ouvert en local.');
        }
        if (json.ok) {
          showSuccessBox(statusEl, data.nom, false);
          form.reset();
        } else {
          showStatus(statusEl, json.message || 'Une erreur est survenue.', true);
        }
      } catch (err) {
        var m = (err && err.message) ? String(err.message) : '';
        if (!m || m === 'Failed to fetch' || m.indexOf('NetworkError') !== -1) {
          m = 'Impossible de joindre le serveur. Lancez le site via Node (npm start) à http://localhost:3000 — pas file:// ni une copie statique sans API.';
        }
        showStatus(statusEl, m, true);
      } finally {
        btn.disabled = false;
      }
    })();
  });

  document.getElementById('form-devis').addEventListener('submit', function (e) {
    e.preventDefault();
    var form = e.target;
    var statusEl = document.getElementById('devis-status');
    var services = getSelectedServices(form, 'services');
    if (services.length === 0) {
      showStatus(statusEl, 'Veuillez sélectionner au moins un service.', true);
      return;
    }
    var data = {
      nom: form.nom.value.trim(),
      email: form.email.value.trim(),
      telephone: form.telephone.value.trim(),
      services: services,
      marque: form.marque.value.trim(),
      quantite: form.quantite.value.trim(),
      date: form.date.value || '',
      description: form.description.value.trim()
    };
    var btn = form.querySelector('button[type="submit"]');
    btn.disabled = true;
    showStatus(statusEl, 'Envoi en cours…', false);
    statusEl.className = 'form-status-wrap form-status-loading';
    fetch(API_BASE + '/api/devis', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data)
    })
      .then(function (r) { return r.text(); })
      .then(function (text) {
        try {
          return JSON.parse(text);
        } catch (ignore) {
          throw new Error('Réponse serveur invalide. Ouvrez le site via http://localhost:3000 (npm start).');
        }
      })
      .then(function (res) {
        if (res.ok) {
          showSuccessBox(statusEl, data.nom, true);
          form.reset();
        } else {
          showStatus(statusEl, res.message || 'Une erreur est survenue.', true);
        }
      })
      .catch(function (err) {
        var m = (err && err.message) ? String(err.message) : '';
        if (!m || m === 'Failed to fetch') {
          m = 'Impossible de joindre le serveur (npm start → http://localhost:3000).';
        }
        showStatus(statusEl, m, true);
      })
      .finally(function () { btn.disabled = false; });
  });

  var nav = document.querySelector('.nav');
  var toggle = document.querySelector('.nav-toggle');
  if (toggle && nav) {
    toggle.addEventListener('click', function () {
      nav.classList.toggle('is-open');
    });
    document.querySelectorAll('.nav a').forEach(function (a) {
      a.addEventListener('click', function () {
        nav.classList.remove('is-open');
      });
    });
  }
})();
