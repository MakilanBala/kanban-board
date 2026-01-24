'use client'
import { HttpLink } from '@apollo/client'
import { ApolloClient, InMemoryCache} from '@apollo/client-integration-nextjs'


export function makeClient() {
  return new ApolloClient({
    link: new HttpLink({ uri: 'https://countries.trevorblades.com/' }),
    cache: new InMemoryCache(),
  })
}