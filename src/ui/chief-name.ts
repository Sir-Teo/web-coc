import {
  changeChiefName,
  nameIssue,
  nameLength,
  nameOffer,
  nameReviewCurrent,
  nameText as text,
  reviewName,
  type NameReview,
} from '../game/chief-name';
import { formatTime, type GameModel } from '../game/model';
import { button, html, n, setText } from './menu-controls';

function offerNote(offer: ReturnType<typeof nameOffer>) {
  const { price, issue, wait } = offer;
  const cost = price ? `${n(price)} Gems` : '';
  if (issue === text.POPUP_NOT_ENOUGH_DIAMONDS_TITLE) return `${cost} · ${issue}`;
  return issue ? issue.replace('<time>', formatTime(wait)) : cost;
}

export function nameSetting(m: GameModel) {
  const offer = nameOffer(m);
  return `<div class="setting-row name-setting">
    <div class="setting-copy"><h3>${html(text.SETTINGS_PLAYERNAME_CURRENT)} <bdi>${html(m.chiefName)}</bdi></h3>
      <p id="chief-name-note">${html(offerNote(offer))}</p></div>
    ${button(
      'change-name',
      `<b>${html(text.CHANGE_NAME_BUTTON)}</b>`,
      'toggle on',
      `aria-describedby="chief-name-note" ${offer.issue ? 'disabled' : ''}`,
    )}
  </div>`;
}

export function updateNameSetting(root: HTMLElement, m: GameModel) {
  const change = root.querySelector<HTMLButtonElement>('[data-action="change-name"]');
  if (!change) return;
  const offer = nameOffer(m);
  if (change.disabled !== !!offer.issue) change.disabled = !!offer.issue;
  setText(root.querySelector('#chief-name-note'), offerNote(offer));
}

type Step = 'free' | 'paid' | 'enter' | 'repeat' | 'confirm';
const wordPrompt = text.CONFIRM_CONFIRM.replace('<confirmword>', text.CONFIRM_WORD);
const reviewChanged = 'This offer changed. Close and review it again.';

function field(step: Step, label: string) {
  return `<label for="chief-input">${html(label)}</label>
    <input id="chief-input" type="text" dir="auto" maxlength="${nameLength}"
      autocomplete="off" autocorrect="off" autocapitalize="${step === 'confirm' ? 'characters' : 'words'}" spellcheck="false"
      aria-describedby="name-error" enterkeyhint="${step === 'confirm' ? 'done' : 'next'}">`;
}

export class NameDialog {
  private step: Step;
  private proposed = '';

  private constructor(private readonly offer: NameReview) {
    this.step = offer.village.openingStep === 11 ? 'enter' : offer.price ? 'paid' : 'free';
  }

  static open(m: GameModel) {
    const offer = reviewName(m);
    return offer && new NameDialog(offer);
  }

  body() {
    const { step, offer } = this;
    let copy: string,
      action = text.CONTINUE;
    if (step === 'free' || step === 'paid') {
      // The web village is local. Explain the point of payment instead of
      // promising the online service's moderation and refund process.
      const intro = offer.price
        ? text.PAID_NAME_CHANGE_INTRO_TEXT.split('\n')[0]
        : text.FREE_NAME_CHANGE_INTRO_TEXT;
      copy = `<p>${html(intro)}</p>`;
      if (offer.price) {
        copy += `<small>Gems are spent when you confirm the new name.</small>`;
        action = `${n(offer.price)}<img src="/assets/hud-native/v19/chief-name-gem.png" alt=" Gems">`;
      }
    } else if (step === 'confirm') {
      copy = `<p>${html(text.SETTINGS_PLAYERNAME_CONFIRM_NEW)}</p>
        <strong dir="auto">${html(this.proposed)}</strong>
        ${field(step, wordPrompt)}`;
      action =
        html(text.BUTTON_CONFIRM) + (offer.price ? `<small>${n(offer.price)} Gems</small>` : '');
    } else {
      copy =
        `<p>${html(text.NAMECHANGE_WARNING)}</p>` +
        field(
          step,
          step === 'enter'
            ? text.SETTINGS_PLAYERNAME_ENTERNEW
            : text.SETTINGS_PLAYERNAME_REENTERNEW,
        );
    }
    return `<div class="modal-body chief-change" data-name-step="${step}">
      ${copy}<span id="name-error" role="alert"></span>
      ${button(`chief-next:${step}`, action, 'chief-next')}
    </div>`;
  }

  private fail(root: HTMLElement, message: string) {
    setText(root.querySelector('#name-error'), message);
    const input = root.querySelector<HTMLInputElement>('#chief-input');
    input?.setAttribute('aria-invalid', 'true');
    input?.select();
  }

  update(root: HTMLElement, m: GameModel) {
    const next = root.querySelector<HTMLButtonElement>('.chief-next');
    if (!next || next.disabled || nameReviewCurrent(m, this.offer)) return;
    next.disabled = true;
    setText(root.querySelector('#name-error'), reviewChanged);
    root.querySelector<HTMLElement>('.close-btn')?.focus();
  }

  advance(root: HTMLElement, m: GameModel, step: string) {
    if (step !== this.step || !nameReviewCurrent(m, this.offer)) {
      this.update(root, m);
      return;
    }
    const value = root.querySelector<HTMLInputElement>('#chief-input')?.value.trim() ?? '';
    switch (this.step) {
      case 'free':
      case 'paid':
        this.step = 'enter';
        break;
      case 'enter': {
        const error = nameIssue(value, m.chiefName);
        if (error) return this.fail(root, error);
        this.proposed = value;
        this.step = 'repeat';
        break;
      }
      case 'repeat':
        if (value !== this.proposed) return this.fail(root, text.ERROR_NAMES_DONT_MATCH);
        this.step = 'confirm';
        break;
      case 'confirm':
        if (value !== text.CONFIRM_WORD)
          return this.fail(root, `Type ${text.CONFIRM_WORD} to continue.`);
        if (changeChiefName(m, this.offer, this.proposed, value)) return 'done';
        return this.fail(root, reviewChanged);
    }
    return 'next';
  }
}
