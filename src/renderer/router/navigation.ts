import { shallowRef } from 'vue';
export const navigationTarget = shallowRef<{
  path: string;
  fullPath: string;
  title: string;
} | null>(null);
export const searchResubmit = shallowRef(0);
