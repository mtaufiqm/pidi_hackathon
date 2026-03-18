import { Box, Card, Center, Container, Stack, Text } from "@chakra-ui/react";
import type { JSX } from "react";

export function UnauthorizedPage(): JSX.Element {
    return (
        <Container>
            <Center>
                <Stack align={"center"}>
                    <Box height={"40vh"}/>
                    <Card.Root variant={"elevated"} bg={"red.solid"} color={"white"}>
                        <Card.Body>
                            <Text>Unauthorized Page</Text>
                            <Text fontWeight={"bold"}>Maaf anda tidak dapat mengakses halaman ini</Text>
                        </Card.Body>
                    </Card.Root>
                </Stack>
            </Center>
        </Container>
    );
}