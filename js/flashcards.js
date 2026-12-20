window.CLFlashcards = (function () {
  const KEY = "flashcards-known";

  function loadKnown() {
    const saved = CLStore.read(KEY, []);
    return Array.isArray(saved) ? saved.slice() : [];
  }

  function saveKnown(ids) {
    CLStore.write(KEY, ids);
  }

  function deck(cards) {
    const list = (cards || []).slice();
    const known = {};
    loadKnown().forEach(function (id) {
      known[id] = true;
    });
    let index = 0;

    function current() {
      return list[index] || null;
    }

    function setIndex(value) {
      if (!list.length) {
        index = 0;
        return null;
      }
      index = Math.max(0, Math.min(list.length - 1, Number(value) || 0));
      return current();
    }

    function next() {
      if (index < list.length - 1) {
        index += 1;
        return current();
      }
      return current();
    }

    function prev() {
      if (index > 0) {
        index -= 1;
        return current();
      }
      return current();
    }

    function mark(cardId, value) {
      if (value) {
        known[cardId] = true;
      } else {
        delete known[cardId];
      }
      const ids = Object.keys(known);
      saveKnown(ids);
      return ids;
    }

    function knownCount() {
      return list.filter(function (card) {
        return known[card.id];
      }).length;
    }

    return {
      cards: list,
      index: function () {
        return index;
      },
      total: function () {
        return list.length;
      },
      current: current,
      setIndex: setIndex,
      next: next,
      prev: prev,
      isKnown: function (cardId) {
        return known[cardId] === true;
      },
      mark: mark,
      knownCount: knownCount,
      knownIds: function () {
        return Object.keys(known);
      }
    };
  }

  function buildQuiz(cards, count) {
    const pool = (cards || []).slice();
    const size = Math.min(count || 5, pool.length);
    if (size === 0) {
      return [];
    }
    const picks = [];
    const used = {};
    for (let index = 0; index < size; index += 1) {
      let position = Math.floor(index * pool.length / size + 1) % pool.length;
      let guard = 0;
      while (used[position] && guard < pool.length) {
        position = (position + 1) % pool.length;
        guard += 1;
      }
      used[position] = true;
      picks.push(pool[position]);
    }
    return picks.map(function (card, order) {
      const distractors = [];
      for (let step = 1; step <= pool.length && distractors.length < 3; step += 1) {
        const other = pool[(order * 3 + step * 5 + 2) % pool.length];
        if (other.id !== card.id && other.back !== card.back &&
          distractors.indexOf(other.back) === -1) {
          distractors.push(other.back);
        }
      }
      const options = distractors.slice(0, 3);
      const correctIndex = order % 4;
      options.splice(correctIndex, 0, card.back);
      return {
        cardId: card.id,
        prompt: card.front,
        topic: card.topic,
        answer: card.back,
        example: card.example,
        options: options,
        correctIndex: correctIndex
      };
    });
  }

  return {
    deck: deck,
    buildQuiz: buildQuiz,
    loadKnown: loadKnown
  };
})();
