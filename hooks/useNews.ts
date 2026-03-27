import useSWR from "swr";
import { fetchCryptoNews, type NewsItem } from "@/lib/api";

export function useNews() {
  return useSWR<NewsItem[]>("crypto-news", fetchCryptoNews, {
    refreshInterval: 90_000,
    revalidateOnFocus: false,
  });
}
