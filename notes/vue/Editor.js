import { createApp, h, ref } from 'vue';
createApp({
  setup() {
    const focus = ref(false);
    return () => [
      h('input', {id:'title', maxlength:100}),
      h('textarea', {id:'body', maxlength:15890, spellcheck:false}),
      h('button', {'aria-pressed':focus.value, onClick:()=>focus.value=!focus.value},
        ['Vue · ',h('span',{class:'focus-label'})])
    ];
  }
}).mount('#editor');
