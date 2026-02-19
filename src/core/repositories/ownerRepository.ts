import { api } from "@/core/api/api";
import {
  OwnerApiResponse,
  OwnerQueryParams,
  OwnerSummaryResponse,
} from "@/types/owner";

const ownerRepository = api.injectEndpoints({
  endpoints: (builder) => ({
    getOwners: builder.query<OwnerApiResponse, OwnerQueryParams>({
      query: (params) => {
        const filteredParams = Object.entries(params)
          .filter(
            ([, value]) =>
              value !== undefined && value !== null && value !== "",
          )
          .reduce((acc, [key, value]) => ({ ...acc, [key]: value }), {});

        return {
          url: "/owners",
          params: filteredParams,
        };
      },
      providesTags: ["Owners"],
    }),
    getOwnerSummary: builder.query<OwnerSummaryResponse, void>({
      query: () => "/owners/summary",
      providesTags: ["OwnerSummary"],
    }),
  }),
});

export const { useGetOwnersQuery, useGetOwnerSummaryQuery } = ownerRepository;
