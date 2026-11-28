<script setup lang="ts">
import { computed, ref } from 'vue';

import { App, Button, Input, Select } from 'ant-design-vue';

import { jsonOptions, localApi } from '../local-api';
import { vAccessibleSelect } from '../select-accessibility';
import ExplorerIcon from './explorer-icon.vue';

const props = withDefaults(
  defineProps<{
    compact?: boolean;
    title?: string;
  }>(),
  {
    compact: false,
    title: '当前页面直连个人 AI 模型',
  },
);

const emit = defineEmits<{
  configured: [model: string];
}>();

const { message } = App.useApp();
const kind = ref<'compatible' | 'deepseek' | 'openai'>('deepseek');
const customBaseUrl = ref('');
const customModel = ref('');
const apiKey = ref('');
const busy = ref(false);
const errorText = ref('');

const resolvedBaseUrl = computed(() => {
  if (kind.value === 'deepseek') return 'https://api.deepseek.com';
  if (kind.value === 'openai') return 'https://api.openai.com/v1';
  return customBaseUrl.value.trim();
});

const canSubmit = computed(() => {
  if (!apiKey.value.trim()) return false;
  if (kind.value === 'compatible' && !resolvedBaseUrl.value) return false;
  return true;
});

async function submit() {
  if (!canSubmit.value || busy.value) return;
  busy.value = true;
  errorText.value = '';
  try {
    const result = await localApi<{ model?: string }>(
      '/ai/quick-setup',
      jsonOptions('POST', {
        mode: 'api',
        kind: kind.value,
        baseUrl: resolvedBaseUrl.value,
        model: customModel.value.trim(),
        protocol: 'chat_completions',
        apiKey: apiKey.value.trim(),
      }),
    );
    const activeModel = result.model || customModel.value.trim() || '默认模型';
    apiKey.value = '';
    message.success(`AI Key 已保存并全局启用（${activeModel}）`);
    emit('configured', activeModel);
  } catch (error) {
    errorText.value =
      error instanceof Error
        ? error.message
        : 'API 配置未成功，请核对 Key 与服务地址。';
  } finally {
    busy.value = false;
  }
}
</script>

<template>
  <div class="jg-inline-ai" :class="{ 'is-compact': props.compact }">
    <div class="jg-inline-ai-head">
      <ExplorerIcon name="chat" />
      <div>
        <strong>{{ props.title }}</strong>
        <span>一次填写自动绑定网址采集、要项解析与邮件助手，无需跳转页面</span>
      </div>
    </div>

    <div class="jg-inline-ai-grid">
      <label>
        <span>模型服务商</span>
        <Select
          v-accessible-select
          v-model:value="kind"
          :disabled="busy"
          aria-label="快捷配置模型服务商"
          :options="[
            { value: 'deepseek', label: 'DeepSeek 官方 (支持联网搜索 / OCR)' },
            { value: 'openai', label: 'OpenAI 官方' },
            { value: 'compatible', label: 'OpenAI 兼容接口' },
          ]"
        />
      </label>

      <label>
        <span>API Key</span>
        <Input.Password
          v-model:value="apiKey"
          :disabled="busy"
          placeholder="粘贴 sk-... 密钥"
          aria-label="快捷配置 API Key"
          @press-enter="submit"
        />
      </label>
    </div>

    <div v-if="kind === 'compatible'" class="jg-inline-ai-grid">
      <label>
        <span>接口 Base URL</span>
        <Input
          v-model:value="customBaseUrl"
          :disabled="busy"
          placeholder="https://example.com/v1"
        />
      </label>
      <label>
        <span>指定模型名称（可选）</span>
        <Input
          v-model:value="customModel"
          :disabled="busy"
          placeholder="如 deepseek-chat / gpt-4.1-mini"
        />
      </label>
    </div>

    <p v-if="errorText" class="jg-inline-ai-error" role="alert">
      {{ errorText }}
    </p>

    <div class="jg-inline-ai-foot">
      <RouterLink to="/japan-grad/ai">打开完整 AI 管理 ↗</RouterLink>
      <Button
        type="primary"
        size="small"
        :loading="busy"
        :disabled="!canSubmit"
        @click="submit"
      >
        保存并立即启用
      </Button>
    </div>
  </div>
</template>

<style scoped>
.jg-inline-ai {
  display: grid;
  gap: 12px;
  padding: 14px 16px;
  margin: 10px 0;
  background: var(--jg-surface);
  border: 1px solid var(--jg-line);
  border-radius: 14px;
}

.jg-inline-ai.is-compact {
  padding: 12px;
}

.jg-inline-ai-head {
  display: flex;
  gap: 10px;
  align-items: flex-start;
}

.jg-inline-ai-head svg {
  flex-shrink: 0;
  width: 18px;
  height: 18px;
  margin-top: 2px;
  color: var(--jg-accent-text);
}

.jg-inline-ai-head strong {
  display: block;
  font-size: 13px;
  font-weight: 650;
  color: var(--jg-text);
}

.jg-inline-ai-head span {
  display: block;
  margin-top: 2px;
  font-size: 11.5px;
  line-height: 1.5;
  color: var(--jg-muted);
}

.jg-inline-ai-grid {
  display: grid;
  grid-template-columns: minmax(170px, 1fr) minmax(190px, 1.25fr);
  gap: 10px;
}

.jg-inline-ai-grid label {
  display: grid;
  gap: 5px;
  margin: 0;
  font-size: 11.5px;
  color: var(--jg-secondary);
}

.jg-inline-ai-error {
  margin: 0;
  font-size: 12px;
  color: var(--jg-danger, #dc2626);
}

.jg-inline-ai-foot {
  display: flex;
  gap: 12px;
  align-items: center;
  justify-content: space-between;
  font-size: 12px;
}

.jg-inline-ai-foot a {
  color: var(--jg-accent-text);
}

@media (max-width: 560px) {
  .jg-inline-ai-grid {
    grid-template-columns: 1fr;
  }
}
</style>
