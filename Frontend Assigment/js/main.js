const testimonials = [
  {
    name: 'Tabish khan',
    quote:
      "Osumare's expertise in pharma marketing is unparalleled. Their strategies helped us navigate complex regulations while driving remarkable growth.",
    image: 'assets/images/tabish-portrait.jpg'
  },
  {
    name: 'Ananya Deshmukh',
    quote:
      'Their conversion-focused landing pages and hyper-local real estate campaigns doubled our qualified property site visits in just one quarter.',
    image: 'assets/images/tabish-portrait.jpg'
  },
  {
    name: 'Rohan Kulkarni',
    quote:
      'Transparent weekly reporting and sharp buyer-persona targeting helped our residential project sell out ahead of schedule.',
    image: 'assets/images/tabish-portrait.jpg'
  }
];

function initFaqAccordion() {
  const items = document.querySelectorAll('.faq-item');

  items.forEach((item) => {
    const trigger = item.querySelector('.faq-trigger');
    const panel = item.querySelector('.faq-panel');
    if (!trigger || !panel) return;

    trigger.addEventListener('click', () => {
      const currentlyOpen = item.classList.contains('is-open');

      items.forEach((other) => {
        other.classList.remove('is-open');
        const otherBtn = other.querySelector('.faq-trigger');
        const otherPanel = other.querySelector('.faq-panel');
        if (otherBtn) otherBtn.setAttribute('aria-expanded', 'false');
        if (otherPanel) otherPanel.hidden = true;
      });

      if (!currentlyOpen) {
        item.classList.add('is-open');
        trigger.setAttribute('aria-expanded', 'true');
        panel.hidden = false;
      }
    });
  });
}

function initTestimonials() {
  const posterEl = document.getElementById('testimonial-poster');
  const avatarEl = document.getElementById('testimonial-avatar');
  const nameEl = document.getElementById('testimonial-name');
  const quoteEl = document.getElementById('testimonial-quote');
  const prevBtn = document.getElementById('testimonial-prev');
  const nextBtn = document.getElementById('testimonial-next');
  const playBtn = document.getElementById('testimonial-play-btn');

  const modal = document.getElementById('video-modal');
  const modalClose = document.getElementById('video-modal-close');
  const modalTitle = document.getElementById('video-modal-title');
  const modalPortrait = document.getElementById('modal-portrait');
  const modalQuote = document.getElementById('modal-quote-preview');

  let activeIndex = 0;

  function renderSlide(index) {
    const item = testimonials[index];
    if (!item) return;

    nameEl.textContent = item.name;
    quoteEl.textContent = item.quote;
    posterEl.src = item.image;
    posterEl.alt = `Video testimonial from ${item.name}`;
    avatarEl.src = item.image;
    avatarEl.alt = item.name;

    if (modalTitle) modalTitle.textContent = `Partner Story — ${item.name}`;
    if (modalPortrait) modalPortrait.src = item.image;
    if (modalQuote) modalQuote.textContent = `"${item.quote}"`;
  }

  prevBtn?.addEventListener('click', () => {
    activeIndex = (activeIndex - 1 + testimonials.length) % testimonials.length;
    renderSlide(activeIndex);
  });

  nextBtn?.addEventListener('click', () => {
    activeIndex = (activeIndex + 1) % testimonials.length;
    renderSlide(activeIndex);
  });

  function closeModal() {
    if (!modal) return;
    modal.hidden = true;
    playBtn?.focus();
  }

  playBtn?.addEventListener('click', () => {
    if (!modal) return;
    modal.hidden = false;
    modalClose?.focus();
  });

  modalClose?.addEventListener('click', closeModal);

  modal?.addEventListener('click', (event) => {
    if (event.target === modal) {
      closeModal();
    }
  });

  document.addEventListener('keydown', (event) => {
    if (event.key === 'Escape' && modal && !modal.hidden) {
      closeModal();
    }
  });
}

function initContactForm() {
  const form = document.getElementById('contact-form');
  const feedback = document.getElementById('form-feedback');
  if (!form || !feedback) return;

  form.addEventListener('submit', (event) => {
    event.preventDefault();

    const name = form.elements.name.value.trim();
    const phone = form.elements.phone.value.trim();
    const email = form.elements.email.value.trim();
    const message = form.elements.message.value.trim();

    feedback.className = 'form-feedback';

    if (!name || !phone || !email || !message) {
      feedback.classList.add('is-error');
      feedback.textContent = 'Please complete all fields before submitting.';
      return;
    }

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      feedback.classList.add('is-error');
      feedback.textContent = 'Please enter a valid email address.';
      form.elements.email.focus();
      return;
    }

    feedback.classList.add('is-success');
    feedback.textContent = `Thank you, ${name}. Our team will reach out shortly.`;
    form.reset();
  });
}

document.addEventListener('DOMContentLoaded', () => {
  initFaqAccordion();
  initTestimonials();
  initContactForm();
});
